// The one place in the kit that knows where Claude Code keeps its transcripts and what a record looks like.
// hooks/context-size.cjs, hooks/language-check.cjs and bin/run-record.cjs require it; skills reach it through bin/transcripts.
// The format is not a public interface: a broken line is skipped, a missing field reads as null or empty, and nothing throws but tail() on a file it cannot read.
const fs = require('fs');
const os = require('os');
const path = require('path');

const projects = () => path.join(os.homedir(), '.claude', 'projects');
const names = (dir) => { try { return fs.readdirSync(dir); } catch { return []; } };
const mtime = (file) => { try { return fs.statSync(file).mtimeMs; } catch { return null; } };

// The directory name Claude Code gives a checkout's sessions.
const encode = (checkout) => checkout.replace(/[^A-Za-z0-9-]/g, '-');

// The transcript of one session, or null. An id is a file name only: a path in it would read a file from outside projects().
function find(sessionId) {
  if (!/^[\w-]+$/.test(sessionId)) return null;
  for (const d of names(projects())) {
    const file = path.join(projects(), d, `${sessionId}.jsonl`);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

// Top-level transcripts, sorted: of one repo (its main checkout's path) with its --claude-worktrees-* directories,
// or of the whole device when repo is null. since (ms): only files modified from then on.
function list({ repo = null, since = null } = {}) {
  const own = repo == null ? null : encode(repo);
  const files = [];
  for (const d of names(projects())) {
    if (own != null && d !== own && !d.startsWith(`${own}--claude-worktrees-`)) continue;
    for (const f of names(path.join(projects(), d))) {
      const file = path.join(projects(), d, f);
      if (f.endsWith('.jsonl') && (since == null || mtime(file) >= since)) files.push(file);
    }
  }
  return files.sort();
}

const sessionId = (transcript) => path.basename(transcript, '.jsonl');

// The transcripts of a top-level transcript's subagents.
function subagents(transcript) {
  const dir = path.join(path.dirname(transcript), sessionId(transcript), 'subagents');
  return names(dir).filter((f) => /^agent-.+\.jsonl$/.test(f)).map((f) => path.join(dir, f));
}

const parse = (line) => { try { const e = JSON.parse(line); return e && typeof e === 'object' ? e : null; } catch { return null; } };

// Every record of a transcript, oldest first, read in chunks: a transcript can be larger than a string may be.
function* records(file) {
  let fd;
  try { fd = fs.openSync(file, 'r'); } catch { return; }
  try {
    const buf = Buffer.alloc(1 << 20);
    let rest = Buffer.alloc(0);
    for (let n; (n = fs.readSync(fd, buf, 0, buf.length, null)) > 0;) {
      rest = Buffer.concat([rest, buf.subarray(0, n)]);
      for (let nl; (nl = rest.indexOf(10)) >= 0; rest = rest.subarray(nl + 1)) {
        const e = parse(rest.toString('utf8', 0, nl));
        if (e) yield e;
      }
    }
    const e = parse(rest.toString('utf8'));
    if (e) yield e;
  } finally { fs.closeSync(fd); }
}
const read = (file) => [...records(file)];

const TAIL = 1 << 20;
// shortcut: only the records in the last TAIL bytes, so one further back reads as none; widen it if that shows.
// Throws when the file cannot be read: the hook that calls it stays silent then.
function tail(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const { size } = fs.fstatSync(fd);
    const buf = Buffer.alloc(Math.min(size, TAIL));
    fs.readSync(fd, buf, 0, buf.length, size - buf.length);
    return buf.toString('utf8').split('\n').map(parse).filter(Boolean); // the first line may be cut: it fails to parse and is skipped
  } finally { fs.closeSync(fd); }
}

const time = (e) => Date.parse(e.timestamp); // NaN without one

// Context size: the tokens a model call was sent, from its record's usage.
const contextSize = (usage) => (usage.input_tokens || 0) + (usage.cache_read_input_tokens || 0) + (usage.cache_creation_input_tokens || 0);

const content = (e) => (Array.isArray(e.message?.content) ? e.message.content : []);

// Where a turn starts: any user record that is neither meta nor a tool result. Looser than an Owner message on purpose (the Drift hook's Language check).
const startsTurn = (e) => e.type === 'user' && !e.isMeta && !content(e).some((b) => b?.type === 'tool_result');

// The tool_use ids of the main thread's calls of one tool.
const toolUses = (e, name) => (e.type === 'assistant' ? content(e).filter((b) => b?.type === 'tool_use' && b.name === name) : []);
function askIds(recs) { // any iterable of records
  const ids = new Set();
  for (const e of recs) if (!e.isSidechain) for (const b of toolUses(e, 'AskUserQuestion')) ids.add(b.id);
  return ids;
}

// The Skill calls an assistant record makes: [{ id, skill }].
const skillCalls = (e) => toolUses(e, 'Skill').filter((b) => typeof b.input?.skill === 'string').map((b) => ({ id: b.id, skill: b.input.skill }));

const flat = (x) => x.replace(/\s+/g, ' ').trim();

// What is in an owner's message but not the owner's words: what the desktop app puts around them, and what the owner pasted.
// A paste ends only at the tag with its own id, so a tag inside the pasted text does not end it early.
const NOT_THEIRS = /<(system-reminder|artifact-view-context|launch-selected-element)\b[^>]*>[\s\S]*?<\/\1>|<pasted_content( [^>]*)>[\s\S]*?<\/pasted_content\2>/g;

// What the owner replied to, quoted by the desktop app: its marker (`<!-- reply -->`, `<!-- reply 3 -->`; a message can hold several) and the "> " lines under it.
const QUOTED = /^<!-- reply(?: \d+)? -->\r?\n(?:>[^\n]*(?:\n|$))*/gm;

// Marked by the app as sent by the owner. The owner's messages through `claude -p` can lack the mark; a Brief always does.
const byOwner = (e) => (e.origin ?? e.attachment?.origin)?.kind === 'human';

// The text of a message as sent: its first block that still holds words without NOT_THEIRS and QUOTED, or null.
function words(c) {
  const blocks = typeof c === 'string' ? [c] : Array.isArray(c) ? c.filter((b) => b?.type === 'text' && typeof b.text === 'string').map((b) => b.text) : [];
  return blocks.map((t) => t.replace(NOT_THEIRS, ' ').replace(QUOTED, ' ').trim()).find(Boolean) ?? null;
}

// An Owner message (CONTEXT.md): { kind: 'typed' | 'answer' | 'command', text, name (command only) }, or null for any other record.
// asks: askIds() of the transcript, which tells an AskUserQuestion answer from any other tool result.
// A message sent while a turn runs is an attachment, not a user record.
function ownerMessage(e, asks) {
  const queued = e.type === 'attachment' && e.attachment?.type === 'queued_command' && e.attachment.commandMode === 'prompt' && byOwner(e);
  if (queued && !e.isSidechain) return typedOrCommand(e, e.attachment.prompt);
  // a compaction's summary is the system's, not the owner's
  if (e.type !== 'user' || e.isSidechain || e.isMeta || e.isCompactSummary) return null;
  const c = e.message?.content;
  const answer = Array.isArray(c) ? c.find((b) => b?.type === 'tool_result' && asks.has(b.tool_use_id)) : null;
  if (answer) {
    const r = answer.content;
    return { kind: 'answer', text: flat(typeof r === 'string' ? r : Array.isArray(r) ? r.filter((b) => b?.type === 'text').map((b) => b.text).join(' ') : '') };
  }
  return typedOrCommand(e, c);
}
function typedOrCommand(e, c) {
  const text = words(c);
  if (text == null) return null;
  const t = flat(text);
  if (t.startsWith('<command-')) {
    const name = /<command-name>([\s\S]*?)<\/command-name>/.exec(text)?.[1];
    const args = /<command-args>([\s\S]*?)<\/command-args>/.exec(text)?.[1] ?? '';
    if (name) { const bare = flat(name).replace(/^\//, ''); return { kind: 'command', name: bare, text: flat(`/${bare} ${args}`) }; }
  }
  // shortcut: any other owner message starting with "<" is hidden; match on something else if that bites
  if (!t || t.startsWith('<')) return null;
  // a Brief: what another session wrote to start this one
  if (!byOwner(e) && /^(Background|Task) \(from the session /.test(t)) return null;
  // the desktop app's own resume note, with no flag to tell it apart
  if (t.startsWith('The app was quit while you were working.')) return null;
  // the harness's line when a turn is stopped, by the owner or by a shutdown
  if (/^\[Request interrupted by user( for tool use)?\]$/.test(t)) return null;
  // the desktop app records a slash command as its own text
  // shortcut: a typed message that opens with one word after a slash ("/tmp is full") reads as a command; tighten it if that bites
  const typed = /^\/([\w:.-]+)(?=\s|$)/.exec(t);
  return typed ? { kind: 'command', name: typed[1], text: t } : { kind: 'typed', text: t };
}

// What an assistant record says, or null.
const agentText = (e) => (e.type === 'assistant' && !e.isSidechain && content(e).filter((b) => b?.type === 'text').map((b) => b.text.trim()).filter(Boolean).join('\n\n')) || null;

// The questions an AskUserQuestion answer record settles: [{ question, answer }], answer as the owner picked or typed it. Empty for a refused or closed one.
const answers = (e) => Object.entries(e.toolUseResult?.answers ?? {}).map(([question, a]) => ({ question, answer: [].concat(a).join(', ') }));

// One Owner message as the commands print it, cut to 80 characters.
const promptLine = (m) => (m.kind === 'answer' ? `(answer) ${m.text.slice(0, 80)}` : m.text.slice(0, 80));

module.exports = { projects, find, list, sessionId, subagents, records, read, tail, time, contextSize, startsTurn, askIds, skillCalls, byOwner, ownerMessage, agentText, answers, promptLine };
