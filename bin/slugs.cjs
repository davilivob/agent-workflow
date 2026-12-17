#!/usr/bin/env node
// The slugs command: every slug's Claim (CONTEXT.md), its Continue group, and what it waits for, in this repo, as JSON. templates/workflow.md **Continue** defines them; where the two differ, this is the bug.
//   slugs                 the whole repo: { slugs, awaitingDisposition, issues, uncommittedSpecs }; a finished spec (`done`, `wontfix`) with no Claim is left out
//   slugs <slug>          that one's entry alone, with `onMain`: whether an `After:` naming it is met
//   --own-batch           .scratch/batch-run is no Claim: only for the Batch run that wrote it
// The same from any worktree: committed files as local `main` has them; plan.md being written, .scratch/batch-run and probe directories from the main checkout. Read-only, no fetch.
// Exit 0: done; Issues the Channel cannot read are `issues.unknown`, its reason, with `list` null. Exit 1: Unknown, its reason on stderr. Exit 2: a usage error.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const specHeader = require('../lib/spec.cjs');
const { blobs } = require('../lib/blobs.cjs');

class Usage extends Error {}
class Unknown extends Error {}

const USAGE = 'usage: slugs [<slug>] [--own-batch]';
// The skills that claim a slug by its directory alone; a new one adds its prefix here.
const PROBES = /^(soak-tune|ux-probe|outcome-audit|arch-audit)-/;
const THIS_OS = { win32: 'windows', darwin: 'macos' }[process.platform] ?? process.platform;

function git(cwd, ...args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28, windowsHide: true });
  if (r.error) throw new Unknown(`git did not run: ${r.error.message}`);
  if (r.status !== 0) throw new Unknown(`git ${args[0]} failed (exit ${r.status})\n${r.stderr.trim()}`);
  return r.stdout;
}
function channel(cwd, ...args) {
  const r = spawnSync(process.execPath, [path.join(__dirname, 'channel.cjs'), ...args], { cwd, encoding: 'utf8', maxBuffer: 1 << 28, windowsHide: true });
  return r.status === 0 ? { out: r.stdout } : { unknown: (r.stderr || r.error?.message || `channel exited ${r.status}`).trim() };
}

const iso = (t) => new Date(t).toISOString();
// What `f` returns, or `none` when the file or directory is not there; any other error is Unknown to the caller.
function ifThere(f, none) {
  try { return f(); } catch (e) { if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return none; throw e; }
}
// The newest modification time of a file under `dir`, or the directory's own when it holds none.
function newest(dir) {
  const times = fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
    .map((e) => ifThere(() => fs.statSync(path.join(e.parentPath ?? e.path, e.name)).mtimeMs, 0));
  return times.length ? Math.max(...times) : fs.statSync(dir).mtimeMs;
}

// One `After:` value → [{ text, slug } | { text, issue, repo, n } | { text }], the last kind unreadable.
// Items are separated by commas; `（…）`, `(…)` and `— …` after an item are its explanation. A comma inside a `—` explanation
// starts a new item only when what follows reads as one on its own (ASCII, then a comma, an explanation or the end), so a list is never cut short silently.
const ITEM = /^\s*(`?)(?:([\w.-]+\/[\w.-]+)#([1-9]\d*)|([\p{L}\p{N}_][\p{L}\p{N}_.-]*))\1\s*/u;
const NEXT = /[,，](?=\s*(`?)(?:[\w.-]+\/[\w.-]+#[1-9]\d*|\w[\w.-]*)\1\s*(?:[,，（(—]|$))/;
function parseAfter(value) {
  const items = [];
  let rest = value;
  for (;;) {
    const m = ITEM.exec(rest);
    if (!m) return [...items, { text: value }];
    const item = m[2] ? { text: value, issue: `${m[2]}#${m[3]}`, repo: m[2], n: m[3] } : { text: value, slug: m[4] };
    rest = rest.slice(m[0].length);
    if (/^[（(]/.test(rest)) {
      let depth = 0, i = 0;
      do { if (/[（(]/.test(rest[i])) depth++; else if (/[）)]/.test(rest[i])) depth--; i++; } while (depth && i < rest.length);
      if (depth) return [...items, { text: value }];
      rest = rest.slice(i).trimStart();
    }
    if (rest.startsWith('—')) { const i = rest.search(NEXT); rest = i < 0 ? '' : rest.slice(i); }
    if (rest && !/^[,，]/.test(rest)) return [...items, { text: value }];
    items.push(item);
    if (!rest) return items;
    rest = rest.slice(1);
  }
}
// One `Overlaps:` value → { text, slug, risk }, or { text } when its slug or risk cannot be read.
function parseOverlap(value) {
  const m = /^(`?)([\p{L}\p{N}_][\p{L}\p{N}_.-]*)\1\s*—\s*(low|medium|high)(?![\w/-])/u.exec(value);
  return m ? { text: value, slug: m[2], risk: m[3] } : { text: value };
}

const section = (text, title) => new RegExp(`^## ${title}.*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm').exec(text)?.[1] ?? null;
// How many recommendations a report lists: numbered items, else `### ` headings, else bullets; null when it lists them some other way.
function recommendations(text) {
  const s = section(text, '建議') ?? '';
  for (const re of [/^\d+[.)] /gm, /^### /gm, /^[-*] /gm]) { const n = s.match(re)?.length; if (n) return n; }
  return null;
}

async function load(ownBatch) {
  const root = /^worktree (.*)$/m.exec(git(process.cwd(), 'worktree', 'list', '--porcelain'))[1]; // the main checkout is always first
  const branches = new Map(git(root, 'for-each-ref', '--format=%(refname:lstrip=2)%09%(committerdate:iso-strict)', 'refs/heads').split('\n').filter(Boolean).map((l) => l.split('\t')));
  if (!branches.has('main')) throw new Unknown('this repo has no local branch `main`');

  // .scratch as main has it
  const committed = new Set(git(root, 'ls-tree', '-r', '-z', '--name-only', '--full-tree', 'refs/heads/main', '--', '.scratch/').split('\0').filter(Boolean));
  const wanted = [...committed].filter((p) => /^\.scratch\/[^/]+\/(spec|report)\.md$/.test(p));
  const texts = wanted.length ? await blobs(root, wanted.map((p) => `refs/heads/main:${p}`)) : [];
  const read = (name) => new Map(wanted.map((p, i) => [p.split('/'), texts[i].replace(/\r\n/g, '\n')]).filter(([p]) => p[2] === name).map(([p, t]) => [p[1], t]));
  const specs = read('spec.md'), reports = read('report.md');

  // main's commits: the subjects' `[<slug>] verb`, and the Issues their messages fix
  const landed = new Map(), fixed = new Set();
  for (const c of git(root, 'log', '-z', '--format=%s%x1f%B', 'refs/heads/main').split('\0')) {
    const [subject, body = ''] = c.split('\x1f');
    const m = /^\[([^\]]+)\]\s*(context:|spec:)?/i.exec(subject);
    if (m) landed.set(m[1], landed.get(m[1]) || !m[2]); // true once a commit carries more than its context or spec
    for (const f of body.matchAll(/Fixes #(\d+)/g)) fixed.add(Number(f[1]));
  }

  // Claims, the kinds in order of precedence: the first one set stays
  const claims = new Map();
  const claim = (slug, kind, at) => { if (!claims.has(slug)) claims.set(slug, { kind, lastMoved: iso(at) }); };
  for (const [b, at] of branches) if (b !== 'main') claim(b, 'executing', at);
  const renamed = []; // [directory, branch] of each worktree whose two names differ, unless a branch of the directory's name exists: that one is other work
  for (const w of git(root, 'worktree', 'list', '--porcelain').split(/\n\n+/)) {
    const slug = /^worktree .*\/\.claude\/worktrees\/([^/\n]+)$/m.exec(w)?.[1];
    const branch = /^branch refs\/heads\/(.*)$/m.exec(w)?.[1];
    if (!slug || !branches.has(branch)) continue;
    claim(slug, 'executing', branches.get(branch));
    if (!branches.has(slug)) renamed.push([slug, branch]);
  }
  const scratch = path.join(root, '.scratch');
  const dirs = ifThere(() => fs.readdirSync(scratch, { withFileTypes: true }), []).filter((e) => e.isDirectory()).map((e) => e.name);
  const mtime = (...p) => ifThere(() => fs.statSync(path.join(scratch, ...p)).mtimeMs, null);
  for (const s of dirs) {
    const at = committed.has(`.scratch/${s}/plan.md`) ? null : mtime(s, 'plan.md');
    if (at != null) claim(s, 'writing the plan', at);
  }
  if (!ownBatch && !committed.has('.scratch/batch-run')) {
    const queue = ifThere(() => fs.readFileSync(path.join(scratch, 'batch-run'), 'utf8'), '');
    for (const s of queue.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) claim(s, 'queued in a Batch run', mtime('batch-run') ?? Date.now());
  }
  const drafts = dirs.filter((s) => !specs.has(s) && mtime(s, 'spec.md') != null);
  // Each is one Claim: the name with a spec is listed, else the directory's; both when both have one. The other keeps its Claim, for a lookup or an After:.
  const hasSpec = (s) => specs.has(s) || drafts.includes(s);
  const unlisted = new Set(renamed.filter(([dir, branch]) => !(hasSpec(dir) && hasSpec(branch))).map(([dir, branch]) => (hasSpec(branch) ? dir : branch)));
  for (const s of dirs) if (PROBES.test(s) && !specs.has(s) && !drafts.includes(s) && !reports.has(s)) claim(s, 'probing', newest(path.join(scratch, s)));

  return { root, specs, reports, landed, fixed, claims, unlisted, drafts, hasPlan: (s) => committed.has(`.scratch/${s}/plan.md`) };
}

const status = (text) => specHeader.field(text, 'Status');
// Only at a line's start, since a spec may quote the line in its text; what follows the colon counts with or without its backticks.
const awaiting = (text) => [...text.matchAll(/^- Awaiting OS-bound verification \(([^)]+)\):(.*)$/gm)]
  .map(([, os, rest]) => ({ os, command: rest.trim().replace(/^`([^`]*)`$/, '$1'), thisDevice: os === THIS_OS }));

// Whether an `After:` naming this slug is met: { result: 'on main' | 'waiting' | 'Unknown', reason }.
function onMain(r, slug) {
  const claim = r.claims.get(slug);
  const claimed = claim ? `, with a Claim (${claim.kind})` : '';
  const text = r.specs.get(slug);
  if (text !== undefined) {
    const st = status(text);
    if (st === 'done') return { result: 'on main', reason: 'its spec is done' };
    if (st === 'wontfix') return { result: 'waiting', reason: 'its spec is wontfix: it will never land' };
    if (awaiting(text).length) return { result: 'on main', reason: 'merged, awaiting an OS-bound verification' };
    return { result: 'waiting', reason: `its spec's Status is ${st ?? 'missing'}${claimed}` };
  }
  if (r.drafts.includes(slug)) return { result: 'waiting', reason: `its spec is not committed${claimed}` };
  if (claim) return { result: 'waiting', reason: `no spec${claimed}` };
  if (r.landed.get(slug)) return { result: 'on main', reason: 'a Direct change, its commits are on main' };
  if (r.landed.has(slug)) return { result: 'waiting', reason: 'only its context or spec commits are on main' };
  return { result: 'Unknown', reason: `no spec, branch or commit is named ${slug}` };
}

// What a spec waits for, and the overlaps that do not block it.
function relations(r, slug, text, issueState) {
  const after = (t) => specHeader.fields(t, 'After').flatMap(parseAfter);
  const overlapsOf = (t) => specHeader.fields(t, 'Overlaps').map(parseOverlap);
  const names = (t, s) => t !== undefined && after(t).some((a) => a.slug === s);
  const waitsFor = after(text).map((a) => {
    if (a.issue) return { kind: 'after', text: a.text, issue: a.issue, ...issueState(a) };
    if (a.slug) return { kind: 'after', text: a.text, slug: a.slug, ...onMain(r, a.slug) };
    return { kind: 'after', text: a.text, result: 'Unknown', reason: 'not a slug or <owner/repo>#<n>, or a list of them' };
  });
  const overlaps = [];
  for (const o of overlapsOf(text)) {
    if (!o.risk) { waitsFor.push({ kind: 'overlap-high', text: o.text, result: 'Unknown', reason: 'no slug and low, medium or high to read' }); continue; }
    const other = r.specs.get(o.slug);
    // high: the one whose After: names the other waits, and this one goes first
    if (o.risk !== 'high' || (names(other, slug) && !names(text, o.slug))) { overlaps.push(o); continue; }
    const on = onMain(r, o.slug);
    const mutual = on.result === 'waiting' && !r.claims.has(o.slug) && !names(text, o.slug) && overlapsOf(other ?? '').some((x) => x.slug === slug && x.risk === 'high');
    waitsFor.push({ kind: 'overlap-high', text: o.text, slug: o.slug, result: on.result,
      reason: mutual ? `${slug} and ${o.slug} wait for each other: neither has an After: naming the other` : on.reason });
  }
  return { waitsFor, overlaps };
}

function entry(r, slug, issueState) {
  const text = r.specs.get(slug);
  const claim = r.claims.get(slug) ?? null;
  const e = { slug, group: claim && 'In progress', spec: text !== undefined ? 'committed' : r.drafts.includes(slug) ? 'uncommitted' : 'none', claim };
  if (text === undefined) return e;
  const st = status(text);
  Object.assign(e, { title: /^# (.*)$/m.exec(text)?.[1].trim() ?? null, status: st, merge: specHeader.field(text, 'Merge') ?? 'auto', plan: specHeader.field(text, 'Plan') ?? 'yes',
    execute: specHeader.field(text, 'Execute') ?? 'sdd', hasPlan: r.hasPlan(slug), waitsFor: [], overlaps: [], awaiting: [] });
  if (st === 'done' || st === 'wontfix') return e;
  e.awaiting = awaiting(text);
  if (!e.awaiting.length) Object.assign(e, relations(r, slug, text, issueState));
  e.group ??= e.awaiting.length ? 'Awaiting OS-bound verification'
    : st !== 'ready-for-agent' ? 'Status unclear'
      : e.waitsFor.some((w) => w.result !== 'on main') ? 'Blocked'
        : e.hasPlan || e.plan === 'no' ? 'Ready' : 'Needs a plan';
  return e;
}

function issues(r) {
  const c = channel(r.root, 'list');
  if (c.unknown) return { unknown: c.unknown, list: null };
  return { unknown: null, list: JSON.parse(c.out).map(({ number, createdAt, title, body }) => {
    const text = (body ?? '').replace(/\r\n/g, '\n');
    return { number, createdAt, title, from: /^From:[ \t]*(.+)$/m.exec(text)?.[1].trim() ?? null,
      what: section(text, 'What')?.trim().split(/\n\s*\n/)[0] || null, applied: r.fixed.has(number) };
  }) };
}

async function main() {
  const args = process.argv.slice(2);
  const names = args.filter((a) => a !== '--own-batch');
  if (names.length > 1 || names.some((a) => !a || a.startsWith('-'))) throw new Usage(USAGE);
  const r = await load(args.includes('--own-batch'));
  const states = new Map(); // one Channel call per Issue, however many specs name it
  const issueState = ({ issue, repo, n }) => {
    if (!states.has(issue)) {
      const c = channel(r.root, 'state', n, '--repo', repo);
      states.set(issue, c.unknown ? { result: 'Unknown', reason: c.unknown } : c.out.trim() === 'closed' ? { result: 'on main', reason: 'the Issue is closed' } : { result: 'waiting', reason: 'the Issue is open' });
    }
    return states.get(issue);
  };
  if (names.length) {
    const on = onMain(r, names[0]);
    if (on.result === 'Unknown') throw new Unknown(on.reason);
    return { ...entry(r, names[0], issueState), onMain: on };
  }
  const slugs = [...new Set([...r.specs.keys(), ...r.claims.keys()])].filter((s) => !r.unlisted.has(s)).sort().map((s) => entry(r, s, issueState)).filter((e) => e.group);
  const awaitingDisposition = [...r.reports].filter(([s, t]) => /^待處置$/m.test(t) && !r.claims.has(s)).map(([slug, t]) => ({ slug,
    date: iso(git(r.root, 'log', '-1', '--diff-filter=A', '--format=%cI', 'refs/heads/main', '--', `.scratch/${slug}/report.md`).trim()), recommendations: recommendations(t) }));
  return { slugs, awaitingDisposition, issues: issues(r), uncommittedSpecs: r.drafts };
}

main().then((o) => process.stdout.write(`${JSON.stringify(o, null, 2)}\n`), (e) => {
  if (e instanceof Usage) { process.stderr.write(`${e.message}\n`); process.exitCode = 2; return; }
  // any other error is a bug in slugs, still Unknown to the caller
  process.stderr.write(`Unknown: ${e instanceof Unknown ? e.message : `slugs failed: ${e.stack}`}\n`);
  process.exitCode = 1;
});
