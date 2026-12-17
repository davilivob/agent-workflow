#!/usr/bin/env node
// The transcripts command: what the sessions on this device said and called, for a skill to read without opening a transcript.
//   transcripts list      one top-level transcript path per line
//   transcripts prompts   one Owner message per line, oldest first: <timestamp>\t<session id>\t<text cut to 80 characters>
//                         (`(answer) ` before an AskUserQuestion answer, a slash command as `/<name> <args>`)
//   transcripts skills    one line per skill and caller, most called first: <count>\t<owner|agent>\t<name>\t<timestamp of the last call>
//                         owner: a slash command the owner sent; agent: a Skill tool call, subagents' included
//   transcripts said --session <id> "<words>"
//                         every time the owner said these words in that session, as part of a message or of a picked or typed answer, whole words
//                         whatever the whitespace: the timestamp, the whole message, and what the agent said last before it, or the question and the answer.
//                         Only what the app marks as sent by the owner counts. Exit 0: found. Exit 1: not found. Exit 2: a usage error, or no such session here.
//   --repo <path>   that repo's main checkout (default: the repo the command runs in) and its worktrees
//   --all           every project on this device
//   --since <ISO>   only transcripts modified since then, and only their records from then on
// A message or call a resumed or forked session copied from an earlier one counts once.
const fs = require('fs');
const { execFileSync } = require('child_process');
const T = require('../lib/transcript.cjs');

class Usage extends Error {}

// transcripts said: how a Dispatched session checks the words its Brief quotes. Returns the exit code.
function said(argv) {
  const i = argv.indexOf('--session');
  const id = i < 0 ? null : argv[i + 1];
  const rest = i < 0 ? argv : argv.filter((_, j) => j !== i && j !== i + 1);
  const quote = (rest[0] ?? '').replace(/\s+/g, '');
  if (!id || rest.length !== 1 || !quote) { process.stderr.write('transcripts: usage: transcripts said --session <id> "<words>"\n'); return 2; }
  // whole words, so that "ok" is not found in "look"; Chinese has no such boundary
  const edge = (c, at) => (/[A-Za-z0-9]/.test(c) ? at : '');
  const chars = [...quote];
  const match = new RegExp(edge(chars[0], '(?<![A-Za-z0-9])') + chars.map((c) => c.replace(/[\\^$.*+?()[\]{}|/-]/, '\\$&')).join('\\s*') + edge(chars.at(-1), '(?![A-Za-z0-9])'));
  const file = T.find(id);
  try { fs.closeSync(fs.openSync(file, 'r')); } catch { process.stderr.write(`transcripts: no transcript of session ${id} on this device\n`); return 2; }
  const asks = T.askIds(T.records(file));
  const found = [];
  let before = null;
  for (const e of T.records(file)) {
    before = T.agentText(e) ?? before;
    const m = T.ownerMessage(e, asks);
    if (m?.kind === 'answer') {
      for (const a of T.answers(e)) if (match.test(a.answer)) found.push(`${e.timestamp}\nAsked: ${a.question}\nAnswered: ${a.answer}`);
    } else if (m && T.byOwner(e) && match.test(m.text)) {
      found.push(`${e.timestamp}\nOwner: ${m.text}\nThe agent, before it: ${before ?? '(nothing)'}`);
    }
  }
  if (found.length) process.stdout.write(`${found.join('\n\n')}\n`);
  return found.length ? 0 : 1;
}

function parseArgs(argv) {
  const o = { sub: argv[0] };
  if (!['list', 'prompts', 'skills'].includes(o.sub)) throw new Usage('usage: transcripts <list|prompts|skills> [--repo <path> | --all] [--since <ISO date>], or transcripts said --session <id> "<words>"');
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--all') { o.all = true; continue; }
    if (a !== '--repo' && a !== '--since') throw new Usage(`unknown argument: ${a}`);
    const v = argv[++i];
    if (v === undefined) throw new Usage(`${a} needs a value`);
    o[a.slice(2)] = v;
  }
  return o;
}

// The main checkout of the repo at dir: the first line of `git worktree list`.
function mainCheckout(dir) {
  let out;
  try { out = execFileSync('git', ['-C', dir, 'worktree', 'list', '--porcelain'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); }
  catch { throw new Usage(`${dir} is not in a git repo: pass --repo <path> or --all`); }
  return /^worktree (.*)$/m.exec(out)[1];
}

function main() {
  const o = parseArgs(process.argv.slice(2));
  const since = o.since === undefined ? null : Date.parse(o.since);
  if (Number.isNaN(since)) throw new Usage(`--since is not a date: ${o.since}`);
  const files = T.list({ repo: o.all ? null : mainCheckout(o.repo ?? process.cwd()), since });
  const inRange = (e) => since == null || T.time(e) >= since;
  const print = (lines) => process.stdout.write(lines.map((l) => `${l}\n`).join(''));
  if (o.sub === 'list') return print(files);

  const prompts = new Map(); // `<timestamp>\t<text>` → { timestamp, session, m }: the same one in a later transcript is a copy
  const calls = new Map(); // tool_use id → { skill, timestamp }
  // oldest file first: of a message in several transcripts, the earlier session is the one that said it
  const age = new Map(files.map((f) => { try { return [f, fs.statSync(f).mtimeMs]; } catch { return [f, 0]; } }));
  for (const file of [...files].sort((x, y) => age.get(x) - age.get(y))) {
    const asks = T.askIds(T.records(file)); // two streamed passes: a transcript can be too large to hold
    for (const e of T.records(file)) {
      if (!e.timestamp || !inRange(e)) continue;
      const m = T.ownerMessage(e, asks);
      const key = m && `${e.timestamp}\t${m.text}`;
      if (m && !prompts.has(key)) prompts.set(key, { timestamp: e.timestamp, session: T.sessionId(file), m });
    }
    if (o.sub !== 'skills') continue;
    for (const f of [file, ...T.subagents(file)]) {
      for (const e of T.records(f)) {
        if (!inRange(e)) continue;
        // a call with no id cannot be told from its copy: each one counts
        for (const c of T.skillCalls(e)) calls.set(c.id ?? `${f}\t${calls.size}`, { skill: c.skill, timestamp: e.timestamp });
      }
    }
  }
  const owner = [...prompts.values()].sort((x, y) => T.time(x) - T.time(y));
  if (o.sub === 'prompts') return print(owner.map((p) => `${p.timestamp}\t${p.session}\t${T.promptLine(p.m)}`));

  const counts = new Map(); // `<owner|agent>\t<name>` → { n, last }
  const count = (k, ts) => {
    const c = counts.get(k) || { n: 0, last: '' };
    c.n++;
    if (ts && (!c.last || Date.parse(ts) > Date.parse(c.last))) c.last = ts;
    counts.set(k, c);
  };
  for (const p of owner) if (p.m.kind === 'command') count(`owner\t${p.m.name}`, p.timestamp);
  for (const c of calls.values()) count(`agent\t${c.skill}`, c.timestamp);
  return print([...counts].sort((x, y) => y[1].n - x[1].n || (x[0] < y[0] ? -1 : 1)).map(([k, c]) => `${c.n}\t${k}\t${c.last}`));
}

try { if (process.argv[2] === 'said') process.exitCode = said(process.argv.slice(3)); else main(); } catch (e) {
  if (!(e instanceof Usage)) throw e;
  process.stderr.write(`transcripts: ${e.message}\n`);
  process.exitCode = 1;
}
