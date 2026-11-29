#!/usr/bin/env node
// The run-record command: measures a Claude Code session from its own transcript and writes a Run record.
//   --route <batch|plan|execute|direct> --slug <slug> [--slug ...]   writes docs/runs/<YYYY-MM-DD-HHMM>-<device>-<slug|batch>.md (or --out) and prints its path;
//                                                 never overwrites one (exit 1). --since limits it to the records from then on.
//   --prompts                                     prints the owner's messages, AskUserQuestion answers and slash commands, one per line, to pick a --since from.
// The session comes from --session or CLAUDE_CODE_SESSION_ID, never from "the newest transcript".
// The transcript format is not a public interface: every field it lacks prints `—`, and none crashes the script.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const DASH = '—';
const SYNTHETIC = '<synthetic>';
const ROUTES = { batch: 'Batch run', plan: 'Plan', execute: 'Execute', direct: 'Direct' };
const NO_TOKENS = { input: null, output: null, cacheRead: null, cacheWrite: null, thinking: null };

class Usage extends Error {}

function readJsonl(file) {
  const out = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    try { const e = JSON.parse(line); if (e && typeof e === 'object') out.push(e); } catch {}
  }
  return out;
}

const time = (e) => Date.parse(e.timestamp); // NaN without one
const iso = (ms) => (ms == null ? DASH : new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z'));
const distinct = (xs) => [...new Set(xs.filter((x) => x != null && x !== ''))];

function measure(records) {
  const tokens = { input: null, output: null, cacheRead: null, cacheWrite: null, thinking: null };
  const add = (k, n) => { if (typeof n === 'number') tokens[k] = (tokens[k] || 0) + n; };
  const seen = new Set();
  const times = records.map(time).filter((t) => !Number.isNaN(t));
  let ctxStart = null, ctxEnd = null;
  for (const e of records) {
    const u = e.message?.usage;
    if (!u) continue;
    // same as contextSize() in hooks/drift.cjs: change both together
    const ctx = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
    // <synthetic>: a record Claude Code writes itself, with zero usage: no model and no Context size
    if (e.type === 'assistant' && e.message.model !== SYNTHETIC) { ctxStart ??= ctx; ctxEnd = ctx; }
    const id = e.message.id;
    if (id != null) { if (seen.has(id)) continue; seen.add(id); } // one message repeats per content block
    add('input', u.input_tokens); add('output', u.output_tokens);
    add('cacheRead', u.cache_read_input_tokens); add('cacheWrite', u.cache_creation_input_tokens);
    add('thinking', u.output_tokens_details?.thinking_tokens);
  }
  return {
    start: times.length ? Math.min(...times) : null,
    end: times.length ? Math.max(...times) : null,
    tokens,
    models: distinct(records.map((e) => e.message?.model)).filter((x) => x !== SYNTHETIC),
    efforts: distinct(records.map((e) => e.effort)),
    ctxStart, ctxEnd,
    compactions: records.filter((e) => e.type === 'system' && e.subtype === 'compact_boundary').length,
  };
}

// Every subagent of the session whose first record is at or after `since` (null: all), oldest first.
function loadSubagents(dir, since) {
  let files;
  try { files = fs.readdirSync(dir).filter((f) => /^agent-.+\.jsonl$/.test(f)); } catch { return []; }
  const subs = [];
  for (const f of files) {
    const id = f.slice('agent-'.length, -'.jsonl'.length);
    let meta = null;
    try { meta = JSON.parse(fs.readFileSync(path.join(dir, `agent-${id}.meta.json`), 'utf8')); } catch {}
    const records = readJsonl(path.join(dir, f));
    const measured = measure(records);
    if (since != null && !(measured.start >= since)) continue;
    subs.push({ id, meta, records, start: measured.start, end: measured.end, measured });
  }
  return subs.sort((x, y) => (x.start ?? 0) - (y.start ?? 0));
}

function formatWall(ms) {
  if (ms == null || Number.isNaN(ms)) return DASH;
  const s = Math.floor(ms / 1000);
  return s < 3600 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
}

const n = (x) => (x == null ? DASH : String(x));
const list = (xs) => (xs.length ? xs.join(', ') : DASH);
const wall = (m) => formatWall(m.start == null ? null : m.end - m.start);

function renderRow(step, by, m, agentType) {
  const t = m.tokens;
  return `| ${[step, by, list(m.models), list(m.efforts), agentType || DASH, wall(m),
    n(t.input), n(t.output), n(t.cacheRead), n(t.cacheWrite), n(t.thinking)].join(' | ')} |`;
}

// The main thread's Bash commands: start = the assistant record holding the tool_use, end = the record holding its tool_result.
function commands(records) {
  const cmds = new Map();
  for (const e of records) {
    const c = e.message?.content;
    if (!Array.isArray(c)) continue;
    for (const b of c) {
      if (e.type === 'assistant' && b?.type === 'tool_use' && b.name === 'Bash' && typeof b.input?.command === 'string' && !cmds.has(b.id))
        cmds.set(b.id, { command: b.input.command, start: time(e), end: time(e) });
      if (e.type === 'user' && b?.type === 'tool_result' && cmds.has(b.tool_use_id)) cmds.get(b.tool_use_id).end = time(e);
    }
  }
  return [...cmds.values()].filter((x) => !Number.isNaN(x.start)).sort((x, y) => x.start - y.start);
}

const MERGE = /^\s*git(\s+-C\s+\S+)?\s+(merge(-base)?|worktree\s+remove|branch\s+-D)\b/;
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const span = (xs) => (xs.length ? { start: xs[0].start, end: Math.max(...xs.map((x) => x.end)), tokens: NO_TOKENS, models: [], efforts: [] } : null);

// The verify and merge spans of one slug; E = the latest end among its subagent rows (null: no verify).
function verifyMerge(cmds, slug, E) {
  const token = new RegExp(`(?<![\\w.-])${esc(slug)}(?![\\w-])`);
  const inWorktree = new RegExp(`worktrees[\\\\/]${esc(slug)}(?![\\w-])`);
  // a merge command: one segment of the command line both runs the git subcommand and names the slug
  const isMerge = (c) => c.command.split(/&&|\|\||[;|\n]/).some((x) => MERGE.test(x) && token.test(x));
  const merges = cmds.filter(isMerge);
  const firstMerge = merges[0]?.start ?? Infinity;
  const verify = E == null ? [] : cmds.filter((c) => c.start > E && c.start < firstMerge && inWorktree.test(c.command) && !isMerge(c));
  return { verify: span(verify), merge: span(merges) };
}

// The largest number of spans overlapping at one instant.
const sideBySide = (spans) => (spans.length ? Math.max(...spans.map((x) => spans.filter((y) => y.start <= x.start && x.start <= y.end).length)) : null);

function parseArgs(argv) {
  const o = { slug: [], result: [], group: [], fixed: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--prompts') { o.prompts = true; continue; }
    const key = { '--route': 'route', '--slug': 'slug', '--session': 'session', '--since': 'since', '--result': 'result',
      '--group': 'group', '--fixed': 'fixed', '--push': 'push', '--out': 'out' }[a];
    if (!key) throw new Usage(`unknown argument: ${a}`);
    const v = argv[++i];
    if (v === undefined) throw new Usage(`${a} needs a value`);
    if (Array.isArray(o[key])) o[key].push(v); else o[key] = v;
  }
  return o;
}

function findTranscript(id) {
  const projects = path.join(os.homedir(), '.claude', 'projects');
  let dirs = [];
  try { dirs = fs.readdirSync(projects); } catch {}
  for (const d of dirs) {
    const file = path.join(projects, d, `${id}.jsonl`);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

const flat = (x) => x.replace(/\s+/g, ' ').trim();

// One --prompts line for an owner record: a typed message, an AskUserQuestion answer (`asks`: its tool_use ids) or a slash command.
function ownerText(e, asks) {
  if (e.type !== 'user' || e.isSidechain || e.isMeta) return null;
  const c = e.message?.content;
  const answer = Array.isArray(c) ? c.find((b) => b?.type === 'tool_result' && asks.has(b.tool_use_id)) : null;
  if (answer) {
    const r = answer.content;
    return `(answer) ${flat(typeof r === 'string' ? r : Array.isArray(r) ? r.filter((b) => b?.type === 'text').map((b) => b.text).join(' ') : '').slice(0, 80)}`;
  }
  const text = typeof c === 'string' ? c : Array.isArray(c) ? c.find((b) => b?.type === 'text')?.text : null;
  if (typeof text !== 'string') return null;
  const t = flat(text);
  if (t.startsWith('<command-')) {
    const name = /<command-name>([\s\S]*?)<\/command-name>/.exec(text)?.[1];
    const args = /<command-args>([\s\S]*?)<\/command-args>/.exec(text)?.[1] ?? '';
    if (name) return flat(`/${flat(name).replace(/^\//, '')} ${args}`).slice(0, 80);
  }
  // shortcut: any other owner message starting with "<" is hidden; match on something else if that bites
  return t && !t.startsWith('<') ? t.slice(0, 80) : null;
}

function readSpec(repo, slug) {
  let text;
  try { text = fs.readFileSync(path.join(repo, '.scratch', slug, 'spec.md'), 'utf8'); } catch { return null; }
  const header = text.split(/\r?\n\r?\n/)[0];
  const field = (k, dflt) => new RegExp(`^${k}:[ \\t]*(.*)$`, 'm').exec(header)?.[1].trim() || dflt;
  return { kb: (Buffer.byteLength(text) / 1024).toFixed(1), plan: field('Plan', 'yes'), execute: field('Execute', 'sdd'), merge: field('Merge', 'auto') };
}

function main() {
  const o = parseArgs(process.argv.slice(2));
  const session = o.session ?? process.env.CLAUDE_CODE_SESSION_ID;
  if (!session) throw new Usage('no session id: pass --session <id> or set CLAUDE_CODE_SESSION_ID');
  if (!/^[\w-]+$/.test(session)) throw new Usage(`not a session id: ${session}`);
  const transcript = findTranscript(session);
  if (!transcript) throw new Usage(`no transcript for session ${session} under ${path.join(os.homedir(), '.claude', 'projects')}`);
  const records = readJsonl(transcript);

  if (o.prompts) {
    const asks = new Set(records.filter((e) => e.type === 'assistant' && !e.isSidechain && Array.isArray(e.message?.content))
      .flatMap((e) => e.message.content).filter((b) => b?.type === 'tool_use' && b.name === 'AskUserQuestion').map((b) => b.id));
    for (const e of records) { const t = ownerText(e, asks); if (t !== null && e.timestamp) process.stdout.write(`${e.timestamp}\t${t}\n`); }
    return 0;
  }
  if (!ROUTES[o.route]) throw new Usage(`--route must be one of ${Object.keys(ROUTES).join(', ')}`);
  const batch = o.route === 'batch';
  const slugs = [...new Set(o.slug)];
  if (batch ? !slugs.length : o.slug.length !== 1) throw new Usage(`--route ${o.route} takes ${batch ? 'one or more' : 'exactly one'} --slug`);
  for (const s of slugs) if (!/^[\w.-]+$/.test(s)) throw new Usage(`not a slug: ${s}`);
  const results = new Map(batch ? o.result.map((r) => {
    const i = r.indexOf('=');
    if (i < 0) throw new Usage(`--result in a Batch run is <slug>=<text>: ${r}`);
    return [r.slice(0, i), r.slice(i + 1)];
  }) : [[slugs[0], o.result.at(-1)]]);
  const since = o.since === undefined ? null : Date.parse(o.since);
  if (Number.isNaN(since)) throw new Usage(`--since is not a timestamp: ${o.since}`);

  let repo;
  try { repo = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { repo = process.cwd(); }
  let device = null;
  try { device = fs.readFileSync(path.join(os.homedir(), '.claude', 'device'), 'utf8').trim() || null; } catch {}

  const inRange = (e) => since == null || time(e) >= since;
  const main = records.filter((e) => !e.isSidechain && inRange(e));
  const m = measure(main);
  const cmds = commands(main);
  const subs = loadSubagents(path.join(path.dirname(transcript), session, 'subagents'), since);
  const subRow = (step, s) => ({ step, by: `subagent: ${s.meta?.description || DASH}`, m: s.measured, agentType: s.meta?.agentType });
  const latestEnd = (xs) => { const ends = xs.map((x) => x.end).filter((x) => x != null); return ends.length ? Math.max(...ends) : null; };
  const vmRows = (slug, by, E) => {
    const { verify, merge } = verifyMerge(cmds, slug, E);
    const none = { start: null, tokens: NO_TOKENS, models: [], efforts: [] };
    return [{ step: 'verify', by, m: verify ?? none }, { step: 'merge', by, m: merge ?? none }];
  };

  // sections: [{ slug, rows }]; a row is { step, by, m, agentType }
  const sections = [];
  let other = [];
  if (batch) {
    const byId = new Map(subs.map((s) => [s.id, s]));
    const top = (s) => { const seen = new Set(); while (s.meta?.parentAgentId && !seen.has(s.id) && byId.has(s.meta.parentAgentId)) { seen.add(s.id); s = byId.get(s.meta.parentAgentId); } return s; };
    const taken = new Set();
    for (const slug of slugs) {
      const rows = [];
      for (const step of ['plan', 'execute'])
        for (const s of subs) if (top(s).meta?.description === `${slug} ${step}`) { rows.push(subRow(step, s)); taken.add(s); }
      const E = latestEnd(rows.map((r) => r.m));
      sections.push({ slug, rows: [...rows, ...vmRows(slug, 'conductor', E)] });
    }
    other = subs.filter((s) => !taken.has(s)).map((s) => subRow(DASH, s));
  } else {
    const slug = slugs[0];
    sections.push({ slug, rows: [{ step: o.route, by: 'session', m, agentType: DASH }, ...subs.map((s) => subRow(o.route, s)),
      ...(o.route === 'execute' ? vmRows(slug, 'session', latestEnd(subs)) : [])] });
  }
  const spans = sections.map(({ rows }) => rows.map((r) => r.m).filter((x) => x.start != null))
    .filter((xs) => xs.length).map((xs) => ({ start: Math.min(...xs.map((x) => x.start)), end: Math.max(...xs.map((x) => x.end)) }));

  const table = (rows) => ['| Step | By | Model | Effort | Agent type | Wall | Input | Output | Cache read | Cache write | Thinking |',
    '| --- | --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |', ...rows.map((r) => renderRow(r.step, r.by, r.m, r.agentType)), ''];
  const sectionText = ({ slug, rows }) => {
    const spec = readSpec(repo, slug);
    const group = o.group.map((g) => g.split('=')).find(([s]) => s === slug)?.[1];
    const tokens = rows.reduce((sum, r) => sum + ['input', 'output', 'cacheRead', 'cacheWrite'].reduce((acc, k) => acc + (r.m.tokens[k] || 0), 0), 0);
    return [`## ${slug}`, '',
      `- Spec: ${spec ? `${spec.kb} KB` : DASH}`,
      `- Plan: ${spec?.plan ?? DASH} · Execute: ${spec?.execute ?? DASH} · Merge: ${spec?.merge ?? DASH}`,
      `- Group: ${{ together: 'Together', alone: 'Alone' }[group] ?? DASH}`,
      `- Result: ${results.get(slug) ?? DASH}`,
      `- Spec fact corrected: ${o.fixed.includes(slug) ? 'yes' : 'no'}`,
      `- Tokens: ${tokens}`, '', ...table(rows)];
  };
  const name = batch ? 'batch' : slugs[0];
  const t = m.tokens;

  const text = [
    `# Run record: ${name}`, '',
    `- Route: ${ROUTES[o.route]}`,
    `- Session: ${session}`,
    `- Device: ${device ?? DASH}`,
    `- Start: ${iso(m.start)}`,
    `- End: ${iso(m.end)}`,
    `- Wall: ${wall(m)}`,
    `- Model: ${list(m.models)}`,
    `- Effort: ${list(m.efforts)}`,
    `- Context size: ${n(m.ctxStart)} → ${n(m.ctxEnd)}`,
    `- Compactions: ${m.compactions}`,
    `- Side by side: ${batch ? n(sideBySide(spans)) : DASH}`,
    `- Push: ${o.push ?? DASH}`,
    `- Tokens: input ${n(t.input)}, output ${n(t.output)}, cache read ${n(t.cacheRead)}, cache write ${n(t.cacheWrite)}, thinking ${n(t.thinking)}`,
    '', ...sections.flatMap(sectionText),
    ...(other.length ? ['## Other subagents', '', ...table(other)] : []),
  ].join('\n');

  const stamp = new Date(m.start ?? Date.now()).toISOString().replace(/^(\d{4}-\d\d-\d\d)T(\d\d):(\d\d).*/, '$1-$2$3');
  const file = o.out ? path.resolve(o.out) : path.join(repo, 'docs', 'runs', `${stamp}-${device ?? 'unknown'}-${name}.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  try { fs.writeFileSync(file, text, { flag: 'wx' }); } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    process.stderr.write(`run-record: ${file} already exists; a Run record is never overwritten\n`);
    return 1;
  }
  process.stdout.write(`${file}\n`);
  return 0;
}

try { process.exitCode = main(); } catch (e) {
  if (!(e instanceof Usage)) throw e;
  process.stderr.write(`run-record: ${e.message}\n`);
  process.exitCode = 2;
}
