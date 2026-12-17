// Runs bin/slugs.cjs in throwaway repos, with a fake `gh` first on PATH, and checks what it prints and its exit code. Needs node and git.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { sandbox, fakeClis } = require('./helpers.cjs');

// shortcut: the fake gh is a script with a #! line, as in channel.test.cjs; add an .exe fake when a Windows device must run this.
if (process.platform === 'win32') { console.log('slugs.test.cjs: skipped on Windows'); process.exit(0); }

const SLUGS = path.join(__dirname, '..', 'bin', 'slugs.cjs');
const { T, env, sh } = sandbox('slugs');
const BIN = path.join(T, 'fakebin');
fs.mkdirSync(BIN);
fakeClis(BIN, ['gh']);
env.PATH = `${BIN}${path.delimiter}${env.PATH}`;
const gh = (rules) => fs.writeFileSync(path.join(BIN, 'fake.json'), JSON.stringify({ gh: rules }));
const NO_ISSUES = { match: '^issue list ', out: '[]' };
gh([NO_ISSUES]);

function repo(name, branch = 'main') {
  const dir = path.join(T, name);
  sh(T, 'init', '-q', '-b', branch, dir);
  sh(dir, 'remote', 'add', 'origin', 'git@github.com:me/app.git');
  sh(dir, 'commit', '-q', '--allow-empty', '-m', 'first');
  return dir;
}
const write = (dir, file, text) => { const f = path.join(dir, file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
// Writes the files and commits them alone, so an uncommitted one beside them stays uncommitted.
function commit(dir, msg, files) {
  for (const [f, text] of Object.entries(files)) write(dir, f, text);
  const names = Object.keys(files);
  if (names.length) sh(dir, 'add', '--', ...names);
  sh(dir, 'commit', '-q', '--allow-empty', '-m', msg, ...(names.length ? ['--', ...names] : []));
}
const spec = (slug) => `.scratch/${slug}/spec.md`;
const READY = 'Status: ready-for-agent\nPlan: no\n';
// One commit adding a spec per entry, each `header` followed by a body.
const specs = (dir, o) => commit(dir, 'specs', Object.fromEntries(Object.entries(o).map(([s, header]) => [spec(s), `${header}\n# ${s}\n\n## Problem Statement\n\nx\n`])));

const run = (dir, ...args) => { const r = spawnSync(process.execPath, [SLUGS, ...args], { cwd: dir, env, encoding: 'utf8' }); return { code: r.status, out: r.stdout, err: r.stderr }; };
function ok(dir, ...args) {
  const r = run(dir, ...args);
  assert.strictEqual(r.code, 0, `slugs ${args.join(' ')}: ${r.err}`);
  return JSON.parse(r.out);
}
const of = (o, slug) => o.slugs.find((s) => s.slug === slug);
const groups = (o) => Object.fromEntries(o.slugs.map((s) => [s.slug, s.group]));
const waits = (s) => s.waitsFor.map((w) => [w.kind, w.slug ?? w.issue, w.result]);

// Groups, one spec each, and the Status values that are no work to do.
const g = repo('groups');
specs(g, {
  ready: READY, 'needs-plan': 'Status: ready-for-agent\n', planned: 'Status: ready-for-agent\nPlan: yes\nMerge: ask\nExecute: inline\n', blocked: `${READY}After: ready\n`,
  finished: 'Status: done\n', dropped: 'Status: wontfix\n', triage: 'Status: needs-triage\n', nothing: 'Merge: ask\n', crlf: 'Status: ready-for-agent\r\nPlan: no\r\n',
});
commit(g, 'plan', { '.scratch/planned/plan.md': '# plan\n' });
commit(g, 'title first', { [spec('titled')]: '# titled\n\nStatus: ready-for-agent\nPlan: no\n\n## Problem Statement\n\nStatus: done\n' });
const here = { darwin: 'macos', win32: 'windows' }[process.platform] ?? process.platform;
commit(g, 'awaiting', { [spec('awaits')]: `${READY}\n## Comments\n\n- Awaiting OS-bound verification (${here}): \`run a\`\n- Awaiting OS-bound verification (plan9): \`run b\`\n- Awaiting OS-bound verification (plan9): \`run c\` by hand, then look\n`,
  [spec('quotes')]: `${READY}\n## Notes\n\nIt adds \`- Awaiting OS-bound verification (macos): \`x\`\` at the end.\n` });
commit(g, 'reports', { '.scratch/ux-probe-a/report.md': '# r\n\n## 建議\n\n1. one\n   - detail\n2. two\n\n## 處置\n\n待處置\n', '.scratch/ux-probe-b/report.md': '# r\n\n## 處置\n\n無建議\n' });
write(g, spec('draft'), READY);
write(g, '.scratch/hopper/notes.md', 'old notes, no probe\n');
const G = ok(g);
assert.deepStrictEqual(groups(G), { ready: 'Ready', 'needs-plan': 'Needs a plan', planned: 'Ready', blocked: 'Blocked', triage: 'Status unclear', nothing: 'Status unclear',
  crlf: 'Ready', titled: 'Ready', awaits: 'Awaiting OS-bound verification', quotes: 'Ready' });
assert.strictEqual(of(G, 'triage').status, 'needs-triage');
assert.strictEqual(of(G, 'nothing').status, null);
const pick = ({ merge, plan, execute, hasPlan, claim }) => ({ merge, plan, execute, hasPlan, claim });
assert.deepStrictEqual(pick(of(G, 'needs-plan')), { merge: 'auto', plan: 'yes', execute: 'sdd', hasPlan: false, claim: null }, 'the defaults of workflow.md');
assert.deepStrictEqual(pick(of(G, 'planned')), { merge: 'ask', plan: 'yes', execute: 'inline', hasPlan: true, claim: null });
assert.deepStrictEqual(of(G, 'awaits').awaiting, [{ os: here, command: 'run a', thisDevice: true }, { os: 'plan9', command: 'run b', thisDevice: false },
  { os: 'plan9', command: '`run c` by hand, then look', thisDevice: false }]);
assert.deepStrictEqual(G.uncommittedSpecs, ['draft']);
assert.strictEqual(G.awaitingDisposition.length, 1);
assert.strictEqual(G.awaitingDisposition[0].slug, 'ux-probe-a');
assert.strictEqual(G.awaitingDisposition[0].recommendations, 2);
assert.ok(!Number.isNaN(Date.parse(G.awaitingDisposition[0].date)));

// The same answer from a worktree of the repo, and from a subdirectory; a detached worktree is no Claim.
sh(g, 'worktree', 'add', '-q', '--detach', path.join(g, '.claude', 'worktrees', 'ready'));
assert.deepStrictEqual(ok(path.join(g, '.claude', 'worktrees', 'ready')), G);
assert.deepStrictEqual(ok(path.join(g, '.scratch', 'ready')), G);

// Claims: each kind, their precedence, and a claimed slug in no other group.
const c = repo('claims');
specs(c, { writing: 'Status: ready-for-agent\n', executing: READY, queued: READY, all: 'Status: ready-for-agent\n', both: 'Status: ready-for-agent\n', free: READY, landed: 'Status: done\n' });
for (const s of ['writing', 'all', 'both']) write(c, `.scratch/${s}/plan.md`, 'Writing\n');
write(c, '.scratch/batch-run', 'queued\r\nall\nboth\n\n');
write(c, '.scratch/soak-tune-x/data/a.csv', '1\n');
write(c, '.scratch/arch-audit-2026-12-16/x.md', '1\n');
write(c, '.scratch/ux-probe-branched/x.md', '1\n');
sh(c, 'branch', 'ux-probe-branched');
fs.utimesSync(path.join(c, '.scratch/soak-tune-x/data/a.csv'), new Date('2026-12-01T00:00:00Z'), new Date('2026-12-01T00:00:00Z'));
fs.utimesSync(path.join(c, '.scratch/batch-run'), new Date('2026-12-02T00:00:00Z'), new Date('2026-12-02T00:00:00Z'));
commit(c, 'report', { '.scratch/ux-probe-done/report.md': '## 處置\n\n待處置\n' });
for (const b of ['executing', 'all', 'direct', 'landed', 'ux-probe-done']) sh(c, 'branch', b);
sh(c, 'worktree', 'add', '-q', '-b', 'other-name', path.join(c, '.claude', 'worktrees', 'in-worktree'));
const C = ok(c);
const kinds = (o) => Object.fromEntries(o.slugs.filter((s) => s.claim).map((s) => [s.slug, s.claim.kind]));
assert.deepStrictEqual(kinds(C), { writing: 'writing the plan', executing: 'executing', queued: 'queued in a Batch run', all: 'executing', both: 'writing the plan', landed: 'executing',
  direct: 'executing', 'in-worktree': 'executing', 'soak-tune-x': 'probing', 'arch-audit-2026-12-16': 'probing', 'ux-probe-done': 'executing', 'ux-probe-branched': 'executing' });
for (const s of C.slugs) assert.strictEqual(s.group === 'In progress', !!s.claim, s.slug);
assert.strictEqual(of(C, 'free').group, 'Ready');
assert.deepStrictEqual(C.awaitingDisposition, [], 'a claimed slug is in no other group');
assert.strictEqual(of(C, 'soak-tune-x').claim.lastMoved, '2026-12-01T00:00:00.000Z');
assert.strictEqual(of(C, 'queued').claim.lastMoved, '2026-12-02T00:00:00.000Z');
assert.strictEqual(of(C, 'direct').claim.lastMoved, new Date(execFileSync('git', ['log', '-1', '--format=%cI', 'direct'], { cwd: c, encoding: 'utf8' }).trim()).toISOString());
assert.strictEqual(of(C, 'direct').spec, 'none');

// One worktree is one Claim when its directory and branch differ: the name with a spec, else the directory's; both are still known by name.
const n = repo('names');
specs(n, { 'branch-spec': READY, 'dir-spec': READY, 'both-dir': READY, 'both-branch': READY, 'on-hidden': `${READY}After: claude/plain\n` });
commit(n, '[claude/plain] first part', {});
write(n, spec('branch-draft'), READY);
const tree = (dir, branch) => sh(n, 'worktree', 'add', '-q', '-b', branch, path.join(n, '.claude', 'worktrees', dir));
for (const [dir, branch] of [['plain', 'claude/plain'], ['random-1', 'branch-spec'], ['dir-spec', 'claude/dir-spec'], ['both-dir', 'both-branch'], ['random-2', 'branch-draft'], ['taken', 'elsewhere']]) tree(dir, branch);
sh(n, 'branch', 'taken'); // another branch's work, so the directory of that name hides neither
const N = ok(n);
assert.deepStrictEqual(Object.keys(kinds(N)), ['both-branch', 'both-dir', 'branch-draft', 'branch-spec', 'dir-spec', 'elsewhere', 'plain', 'taken']);
assert.strictEqual(of(N, 'on-hidden').group, 'Blocked', 'an After: naming the unlisted name still waits');
for (const s of ['claude/plain', 'random-1']) { const o = ok(n, s); assert.deepStrictEqual([o.claim.kind, o.onMain.result], ['executing', 'waiting'], s); }

// --own-batch: the run's own queue is no Claim; every other Claim stays.
const own = ok(c, '--own-batch');
assert.strictEqual(of(own, 'queued').group, 'Ready');
assert.strictEqual(of(own, 'both').claim.kind, 'writing the plan');

// After: and Overlaps:.
const d = repo('deps');
commit(d, '[direct-done] build it', {});
commit(d, '[direct-context] context: terms', {});
commit(d, '[spec-only] spec: later deleted', {});
commit(d, '[direct-capital] Context: terms', {});
commit(d, '[drain-parallel] build it', {});
commit(d, '[direct-open] first part', {});
sh(d, 'branch', 'direct-open');
commit(d, 'awaiting', { [spec('awaits')]: `${READY}\n## Comments\n\n- Awaiting OS-bound verification (plan9): \`x\`\n` });
specs(d, {
  done: 'Status: done\n', 'done-2': 'Status: done\n', open: READY, wontfix: 'Status: wontfix\n', '快照': 'Status: done\n',
  one: `${READY}After: done\n`, many: `${READY}After: \`done\`, done-2\n`, twice: `${READY}After: done\nAfter: open\n`,
  noted: `${READY}After: done — uses its schema, all of it（和 server，以及 x）\n`, parens: `${READY}After: done（已在 \`main\`，\`319fb98\`）, done-2 (its API)\n`,
  'noted-list': `${READY}After: done — its schema, open — its API\n`,
  unicode: `${READY}After: 快照\n`,
  'on-awaiting': `${READY}After: awaits\n`, 'on-wontfix': `${READY}After: wontfix\n`,
  'on-direct': `${READY}After: direct-done\n`, 'on-context': `${READY}After: direct-context\n`, 'on-spec-only': `${READY}After: spec-only\n`, 'on-capital': `${READY}After: direct-capital\n`, 'on-drain': `${READY}After: drain\n`, 'on-direct-open': `${READY}After: direct-open\n`,
  prose: `${READY}After: firehose \`station-metrics\`（跨 repo）\n`, empty: `${READY}After:\n`, trailing: `${READY}After: done,\n`, missing: 'Status: ready-for-agent\nAfter: no-such-slug\n',
  closed: `${READY}After: me/other#7（它的 SDK）\n`, opened: `${READY}After: me/other#8\n`, offline: `${READY}After: me/other#9\n`,
  low: `${READY}Overlaps: open — low: same file\nOverlaps: \`done\` — medium: same block\n`, norisk: `${READY}Overlaps: open — same file\n`, between: `${READY}Overlaps: open — medium-high: x\n`, either: `${READY}Overlaps: open — low/high: x\n`,
  high: `${READY}Overlaps: open — high: same logic\n`, 'high-done': `${READY}Overlaps: done — high: same logic\n`,
  first: `${READY}Overlaps: second — high: first goes first\n`, second: `${READY}After: first — Overlaps high\nOverlaps: first — high: waits\n`,
  'half-a': `${READY}Overlaps: half-b — high: x\n`, 'half-b': `${READY}Overlaps: half-a — high: x\n`,
  'mutual-a': `${READY}Overlaps: mutual-b — high: x\n`, 'mutual-b': `${READY}Overlaps: mutual-a — high: x\n`,
});
sh(d, 'branch', 'half-b');
gh([NO_ISSUES, { match: '^issue view 7 -R me/other ', out: '{"state":"CLOSED"}' }, { match: '^issue view 8 -R me/other ', out: '{"state":"OPEN"}' }, { match: '^issue view 9 ', code: 1, err: 'could not connect' }]);
const D = ok(d);
const expectWaits = {
  one: ['Ready', [['after', 'done', 'on main']]],
  many: ['Ready', [['after', 'done', 'on main'], ['after', 'done-2', 'on main']]],
  twice: ['Blocked', [['after', 'done', 'on main'], ['after', 'open', 'waiting']]],
  noted: ['Ready', [['after', 'done', 'on main']]],
  parens: ['Ready', [['after', 'done', 'on main'], ['after', 'done-2', 'on main']]],
  'noted-list': ['Blocked', [['after', 'done', 'on main'], ['after', 'open', 'waiting']]],
  unicode: ['Ready', [['after', '快照', 'on main']]],
  'on-awaiting': ['Ready', [['after', 'awaits', 'on main']]],
  'on-wontfix': ['Blocked', [['after', 'wontfix', 'waiting']]],
  'on-direct': ['Ready', [['after', 'direct-done', 'on main']]],
  'on-context': ['Blocked', [['after', 'direct-context', 'waiting']]],
  'on-spec-only': ['Blocked', [['after', 'spec-only', 'waiting']]],
  'on-capital': ['Blocked', [['after', 'direct-capital', 'waiting']]],
  'on-drain': ['Blocked', [['after', 'drain', 'Unknown']]],
  'on-direct-open': ['Blocked', [['after', 'direct-open', 'waiting']]],
  prose: ['Blocked', [['after', undefined, 'Unknown']]],
  empty: ['Blocked', [['after', undefined, 'Unknown']]],
  trailing: ['Blocked', [['after', 'done', 'on main'], ['after', undefined, 'Unknown']]],
  missing: ['Blocked', [['after', 'no-such-slug', 'Unknown']]],
  closed: ['Ready', [['after', 'me/other#7', 'on main']]],
  opened: ['Blocked', [['after', 'me/other#8', 'waiting']]],
  offline: ['Blocked', [['after', 'me/other#9', 'Unknown']]],
  low: ['Ready', []],
  norisk: ['Blocked', [['overlap-high', undefined, 'Unknown']]],
  between: ['Blocked', [['overlap-high', undefined, 'Unknown']]],
  either: ['Blocked', [['overlap-high', undefined, 'Unknown']]],
  high: ['Blocked', [['overlap-high', 'open', 'waiting']]],
  'high-done': ['Ready', [['overlap-high', 'done', 'on main']]],
  first: ['Ready', []],
  second: ['Blocked', [['after', 'first', 'waiting'], ['overlap-high', 'first', 'waiting']]],
  'mutual-a': ['Blocked', [['overlap-high', 'mutual-b', 'waiting']]],
  'mutual-b': ['Blocked', [['overlap-high', 'mutual-a', 'waiting']]],
};
for (const [s, want] of Object.entries(expectWaits)) assert.deepStrictEqual([of(D, s).group, waits(of(D, s))], want, s);
const reason = (s) => of(D, s).waitsFor.at(-1).reason;
assert.match(reason('on-wontfix'), /wontfix/);
assert.match(reason('mutual-a'), /each other/);
assert.match(reason('half-a'), /with a Claim \(executing\)/, 'the other one is already being executed, so it waits for nobody');
assert.match(reason('offline'), /could not connect/);
assert.strictEqual(of(D, 'prose').waitsFor[0].text, 'firehose `station-metrics`（跨 repo）', 'the original text');
assert.strictEqual(of(D, 'norisk').waitsFor[0].text, 'open — same file');
assert.strictEqual(of(D, 'missing').hasPlan, false);
assert.strictEqual(of(D, 'missing').plan, 'yes', 'a Blocked spec says whether it still needs a plan');
assert.deepStrictEqual(of(D, 'low').overlaps, [{ text: 'open — low: same file', slug: 'open', risk: 'low' }, { text: '`done` — medium: same block', slug: 'done', risk: 'medium' }]);
assert.deepStrictEqual(of(D, 'first').overlaps.map((o) => o.risk), ['high'], 'the one that goes first still shows the overlap');

// slugs <slug>: that one alone, with whether it is on main.
const one = (dir, s) => { const o = ok(dir, s); return [o.slug, o.group, o.onMain.result]; };
assert.deepStrictEqual(one(d, 'done'), ['done', null, 'on main']);
assert.deepStrictEqual(one(d, 'open'), ['open', 'Ready', 'waiting']);
assert.deepStrictEqual(one(d, 'direct-done'), ['direct-done', null, 'on main']);
assert.deepStrictEqual(one(d, 'direct-open'), ['direct-open', 'In progress', 'waiting']);
assert.deepStrictEqual(one(d, 'awaits'), ['awaits', 'Awaiting OS-bound verification', 'on main']);
assert.deepStrictEqual(ok(d, 'twice').waitsFor, of(D, 'twice').waitsFor);
assert.strictEqual(ok(g, 'draft').spec, 'uncommitted');
const none = run(d, 'drain');
assert.strictEqual(none.code, 1);
assert.match(none.err, /^Unknown: .*drain/);

// Issues: applied ones marked, `Fixes #43` not taken for #4; a failing Channel leaves every other group.
const body = 'From: me/kit @ abc1234\n\n## What\n\nDo the thing. Then more.\n\n## Why\n\nx\n';
gh([{ match: '^issue list ', out: JSON.stringify([{ number: 4, createdAt: '2026-12-01T00:00:00Z', title: 'a', body }, { number: 43, createdAt: '2026-12-02T00:00:00Z', title: 'b', body: '' }]) }]);
const i = repo('issues');
commit(i, '[x] change\n\nFixes #43', {});
assert.deepStrictEqual(ok(i).issues, { unknown: null, list: [
  { number: 4, createdAt: '2026-12-01T00:00:00Z', title: 'a', from: 'me/kit @ abc1234', what: 'Do the thing. Then more.', applied: false },
  { number: 43, createdAt: '2026-12-02T00:00:00Z', title: 'b', from: null, what: null, applied: true }] });
gh([{ match: '.', code: 1, err: 'could not connect' }]);
const off = ok(g);
assert.match(off.issues.unknown, /could not connect/);
assert.strictEqual(off.issues.list, null, 'never an empty list');
assert.deepStrictEqual(off.slugs, G.slugs);

// Unknown as a whole: no main, no repo. Usage errors: exit 2.
const m = repo('nomain', 'trunk');
assert.strictEqual(run(m).code, 1);
assert.match(run(m).err, /^Unknown: .*main/);
fs.mkdirSync(path.join(T, 'norepo'));
assert.strictEqual(run(path.join(T, 'norepo')).code, 1);
for (const args of [['a', 'b'], ['--bogus'], ['']]) assert.strictEqual(run(g, ...args).code, 2, args.join(' '));
// An empty repo of specs is an empty answer, not an error; nothing was written anywhere.
gh([NO_ISSUES]);
assert.deepStrictEqual(ok(i).slugs, []);
assert.strictEqual(execFileSync('git', ['status', '--porcelain'], { cwd: i, encoding: 'utf8' }), '');

console.log('slugs.test.cjs: all passed');
