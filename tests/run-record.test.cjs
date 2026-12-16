// Runs bin/run-record.cjs on a hand-written transcript under a throwaway home and checks the Run record it writes. Needs node and git.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const RUN_RECORD = path.join(__dirname, '..', 'bin', 'run-record.cjs');
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'run-record-')));
process.on('exit', () => fs.rmSync(T, { recursive: true, force: true }));

const env = { ...process.env };
delete env.CLAUDE_CODE_SESSION_ID; // the session running this test sets it
const HOME = path.join(T, 'home'); // USERPROFILE is what os.homedir() reads on Windows
fs.mkdirSync(path.join(HOME, '.claude'), { recursive: true });
env.HOME = env.USERPROFILE = HOME;
fs.writeFileSync(path.join(HOME, '.claude', 'device'), 'mbp\n');
const REPO = path.join(T, 'repo');
fs.mkdirSync(REPO);
execFileSync('git', ['init', '-q'], { cwd: REPO, env, stdio: 'ignore' });

function run(args, extraEnv = {}) {
  const r = spawnSync('node', [RUN_RECORD, ...args], { cwd: REPO, env: { ...env, ...extraEnv }, encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

// The fixture.
const T_ = (hms) => `2026-11-29T${hms}.000Z`;
const usage = (i, o, cr, cw, th) => ({ input_tokens: i, output_tokens: o, cache_read_input_tokens: cr, cache_creation_input_tokens: cw,
  ...(th === undefined ? {} : { output_tokens_details: { thinking_tokens: th } }) });
const u = (ts, text) => ({ type: 'user', isSidechain: false, timestamp: T_(ts), message: { role: 'user', content: text } });
const a = (id, ts, usg, content = [{ type: 'text', text: 'ok' }]) => ({ type: 'assistant', isSidechain: false, effort: 'high', timestamp: T_(ts),
  message: { id, role: 'assistant', model: 'claude-opus-5-5', content, usage: usg } });
const bash = (id, command) => ({ type: 'tool_use', id, name: 'Bash', input: { command } });
const r = (ts, id) => ({ type: 'user', isSidechain: false, timestamp: T_(ts),
  message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'ok' }] } });
const jsonl = (records) => records.map((e) => (typeof e === 'string' ? e : JSON.stringify(e))).join('\n') + '\n';

const MAIN = [
  u('10:00:00', 'start the batch'),
  { type: 'user', isMeta: false, isSidechain: false, timestamp: T_('10:00:01'), message: { role: 'user', content: '<system-reminder>x</system-reminder>' } },
  a('m1', '10:00:05', usage(10, 50, 1000, 200, 5)),
  a('m1', '10:00:06', usage(10, 50, 1000, 200, 5)), // same message.id: counted once
  'not json',
  // --prompts only, before 10:10:00 and with no usage: no other value moves
  u('10:05:00', '<command-name>/drain</command-name>\n<command-message>drain</command-message>\n<command-args>alpha beta</command-args>'),
  { type: 'user', isSidechain: false, message: { role: 'user', content: 'no timestamp' } },
  { type: 'assistant', isSidechain: false, timestamp: T_('10:08:00'), message: { id: 'q1', role: 'assistant',
    content: [{ type: 'tool_use', id: 'ask1', name: 'AskUserQuestion', input: {} }, { type: 'tool_use', id: 'ask2', name: 'AskUserQuestion', input: {} }] } },
  { type: 'user', isSidechain: false, timestamp: T_('10:08:10'), message: { role: 'user',
    content: [{ type: 'tool_result', tool_use_id: 'ask1', content: [{ type: 'text', text: 'Merge?="ask"\n\n  Plan?="no"' }] }] } },
  { type: 'user', isSidechain: false, timestamp: T_('10:08:20'), message: { role: 'user',
    content: [{ type: 'tool_result', tool_use_id: 'ask2', content: 'Push?="yes"' }] } },
  u('10:10:00', 'owner last-round reply'),
  a('m2', '10:10:05', usage(20, 70, 3000, 400, 7)),
  { type: 'system', subtype: 'compact_boundary', isSidechain: false, timestamp: T_('10:20:00') },
  a('m3', '10:30:00', usage(1, 30, 500, 100), [bash('tu1', 'cd .claude/worktrees/alpha && sh tests/run.sh'),
    // none is alpha's merge: each, counted as one, would empty alpha's verify row; their ends stay within it
    bash('tu5', 'cd .claude/worktrees/alpha && git status && sh tests/merge.test.sh'),
    bash('tu6', 'git -C .claude/worktrees/alpha commit -m "[alpha] fix the merge order"'),
    bash('tu7', 'git -C .claude/worktrees/merge-ask log alpha'),
    bash('tu8', 'git merge gamma && git log alpha'),
    bash('tu9', 'cd .claude/worktrees/alpha-2 && sh tests/merge.test.sh')]), // another slug's worktree: would stretch alpha's verify
  r('10:31:00', 'tu5'), r('10:31:10', 'tu6'), r('10:31:20', 'tu7'), r('10:31:30', 'tu8'),
  r('10:32:00', 'tu1'),
  r('10:32:50', 'tu9'),
  a('m4', '10:33:00', usage(1, 10, 600, 0), [bash('tu2', 'git merge-base --is-ancestor main alpha')]),
  r('10:33:10', 'tu2'),
  a('m5', '10:34:00', usage(1, 20, 700, 50), [bash('tu3', 'git worktree remove .claude/worktrees/alpha && git branch -D alpha')]),
  r('10:35:00', 'tu3'),
  a('m6', '10:36:00', usage(1, 1, 800, 0), [bash('tu4', 'git -C .claude/worktrees/alpha-2 log')]), // another slug's worktree (Task 2)
  { type: 'assistant', isSidechain: false, timestamp: T_('10:36:10'), // written by Claude Code itself: no model, no Context size
    message: { id: 'syn1', role: 'assistant', model: '<synthetic>', content: [{ type: 'text', text: 'No response requested.' }], usage: usage(0, 0, 0, 0) } },
  r('10:36:30', 'tu4'),
];
const SUBS = [
  { id: 'a1', meta: { agentType: 'general-purpose', description: 'alpha plan', spawnDepth: 1 }, first: '10:01:00', last: '10:06:00', model: 'claude-opus-5-5', effort: 'high', usage: usage(5, 100, 2000, 300, 40) },
  { id: 'a2', meta: { agentType: 'general-purpose', description: 'alpha execute', spawnDepth: 1 }, first: '10:11:00', last: '10:25:00', model: 'claude-opus-5-5', effort: 'high', usage: usage(6, 200, 4000, 500, 60) },
  { id: 'a3', meta: { agentType: 'general-purpose', description: 'Implement Task 1', parentAgentId: 'a2', spawnDepth: 2 }, first: '10:12:00', last: '10:20:00', model: 'claude-sonnet-5-5', effort: 'medium', usage: usage(7, 300, 1000, 100, 30) },
  { id: 'a4', meta: { agentType: 'Explore', description: 'beta execute', spawnDepth: 1 }, first: '10:12:30', last: '10:13:00', model: 'claude-haiku-4-5', usage: usage(2, 20, 100, 10) }, // no effort, no thinking
  { id: 'a0', meta: null, first: '10:02:00', last: '10:03:00', model: 'claude-opus-5-5', effort: 'high', usage: usage(1, 1, 1, 1) }, // no .meta.json
  { id: 'a5', meta: { agentType: 'general-purpose', description: 'Spec review', spawnDepth: 1 }, first: '10:15:00', last: '10:16:00', model: 'claude-opus-5-5', effort: 'high', usage: usage(1, 1, 1, 1) },
];
const PROJECT = path.join(HOME, '.claude', 'projects', '-tmp-repo');
const SUBDIR = path.join(PROJECT, 'sess-1', 'subagents');
fs.mkdirSync(SUBDIR, { recursive: true });
fs.writeFileSync(path.join(PROJECT, 'sess-1.jsonl'), jsonl(MAIN));
for (const s of SUBS) {
  if (s.meta) fs.writeFileSync(path.join(SUBDIR, `agent-${s.id}.meta.json`), JSON.stringify(s.meta));
  fs.writeFileSync(path.join(SUBDIR, `agent-${s.id}.jsonl`), jsonl([
    { type: 'assistant', isSidechain: true, ...(s.effort ? { effort: s.effort } : {}), timestamp: T_(s.first),
      message: { id: `s-${s.id}`, role: 'assistant', model: s.model, content: [{ type: 'text', text: 'done' }], usage: s.usage } },
    { type: 'user', isSidechain: true, timestamp: T_(s.last), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'x', content: 'ok' }] } },
  ]));
}
// Another session, newer than ours: never read.
const OTHER = path.join(HOME, '.claude', 'projects', '-other', 'sess-2.jsonl');
fs.mkdirSync(path.dirname(OTHER), { recursive: true });
fs.writeFileSync(OTHER, jsonl([{ type: 'assistant', isSidechain: false, timestamp: T_('10:40:00'),
  message: { id: 'o1', role: 'assistant', model: 'claude-other', content: [], usage: usage(999999, 1, 1, 1) } }]));
const future = new Date(Date.now() + 3600e3);
fs.utimesSync(OTHER, future, future);

fs.mkdirSync(path.join(REPO, '.scratch', 'alpha'), { recursive: true });
fs.mkdirSync(path.join(REPO, '.scratch', 'beta'), { recursive: true });
fs.writeFileSync(path.join(REPO, '.scratch', 'alpha', 'spec.md'), '# alpha\n\nStatus: ready-for-agent\nMerge: ask\nPlan: yes\nExecute: sdd\n\n## Notes\n\nMerge: auto\n');
fs.writeFileSync(path.join(REPO, '.scratch', 'beta', 'spec.md'), 'Status: ready-for-agent\n\n# beta\n');

// No session: exit 2.
let x = run(['--route', 'plan', '--slug', 'alpha']);
assert.strictEqual(x.code, 2, `no session: exit 2, got ${x.code}: ${x.err}`); assert.ok(x.err.includes('run-record: '), `no session: ${x.err}`);
// Unknown session: exit 2.
assert.strictEqual(run(['--route', 'plan', '--slug', 'alpha', '--session', 'nope']).code, 2, 'unknown session: exit 2');
// A non-ASCII slug: exit 2, and the message says what a slug may hold.
x = run(['--route', 'plan', '--slug', 'workbot-快照', '--session', 'sess-1']);
assert.strictEqual(x.code, 2, `non-ASCII slug: exit 2, got ${x.code}`); assert.ok(x.err.includes('not a slug: workbot-快照 (ASCII'), `non-ASCII slug: ${x.err}`);
// --prompts: owner messages, AskUserQuestion answers and slash commands, raw timestamps, tab-separated; none without a timestamp.
x = run(['--prompts'], { CLAUDE_CODE_SESSION_ID: 'sess-1' });
assert.strictEqual(x.out, ['2026-11-29T10:00:00.000Z\tstart the batch', '2026-11-29T10:05:00.000Z\t/drain alpha beta',
  '2026-11-29T10:08:10.000Z\t(answer) Merge?="ask" Plan?="no"', '2026-11-29T10:08:20.000Z\t(answer) Push?="yes"',
  '2026-11-29T10:10:00.000Z\towner last-round reply', ''].join('\n'), `prompts: ${x.out}${x.err}`);
// Direct from the owner's last-round reply, session id from the env.
x = run(['--route', 'direct', '--slug', 'gamma', '--since', '2026-11-29T10:10:00.000Z', '--result', 'merged', '--out', path.join(T, 'd.md')], { CLAUDE_CODE_SESSION_ID: 'sess-1' });
assert.strictEqual(x.code, 0, `direct: exit 0, got ${x.code}: ${x.err}`); assert.strictEqual(x.out.trim(), path.join(T, 'd.md'), 'direct: prints the path');
const d = fs.readFileSync(path.join(T, 'd.md'), 'utf8');
for (const line of [
  '# Run record: gamma', '- Route: Direct', '- Session: sess-1', '- Device: mbp',
  '- Start: 2026-11-29T10:10:00Z', '- End: 2026-11-29T10:36:30Z', '- Wall: 26m 30s',
  '- Model: claude-opus-5-5', '- Effort: high', '- Context size: 3420 → 801', '- Compactions: 1',
  '- Side by side: —', '- Push: —',
  '- Tokens: input 24, output 131, cache read 5600, cache write 550, thinking 7',
  '- Spec: —', '- Plan: — · Execute: — · Merge: —', '- Group: —', '- Result: merged', '- Spec fact corrected: no',
  '| direct | session | claude-opus-5-5 | high | — | 26m 30s | 24 | 131 | 5600 | 550 | 7 |',
  '| direct | subagent: alpha execute | claude-opus-5-5 | high | general-purpose | 14m 0s | 6 | 200 | 4000 | 500 | 60 |',
  '| direct | subagent: beta execute | claude-haiku-4-5 | — | Explore | 0m 30s | 2 | 20 | 100 | 10 | — |',
]) assert.ok(d.split('\n').includes(line), `direct: missing "${line}" in:\n${d}`);
assert.ok(!d.includes('alpha plan'), 'direct: a subagent started before --since is left out');
assert.ok(!d.includes('999999') && !d.includes('claude-other'), 'another session is never read');
// Plan, whole session, default path, spec read with defaults.
x = run(['--route', 'plan', '--slug', 'alpha', '--session', 'sess-1', '--result', 'planned', '--fixed', 'alpha']);
const planPath = path.join(T, 'repo', 'docs', 'runs', '2026-11-29-1000-mbp-alpha.md');
assert.strictEqual(x.code, 0, `plan: exit 0, got ${x.code}: ${x.err}`); assert.strictEqual(fs.realpathSync(x.out.trim()), planPath, 'plan: default path');
const p = fs.readFileSync(planPath, 'utf8');
const kb = (Buffer.byteLength(fs.readFileSync(path.join(T, 'repo', '.scratch', 'alpha', 'spec.md'))) / 1024).toFixed(1);
for (const line of [
  '- Route: Plan', '- Start: 2026-11-29T10:00:00Z', '- End: 2026-11-29T10:36:30Z', '- Wall: 36m 30s', '- Context size: 1210 → 801',
  '- Tokens: input 34, output 181, cache read 6600, cache write 750, thinking 12',
  `- Spec: ${kb} KB`, '- Plan: yes · Execute: sdd · Merge: ask', '- Result: planned', '- Spec fact corrected: yes',
  '| plan | subagent: alpha plan | claude-opus-5-5 | high | general-purpose | 5m 0s | 5 | 100 | 2000 | 300 | 40 |',
]) assert.ok(p.split('\n').includes(line), `plan: missing "${line}" in:\n${p}`);
// Never overwritten.
const before = fs.readFileSync(planPath, 'utf8');
assert.strictEqual(run(['--route', 'plan', '--slug', 'alpha', '--session', 'sess-1']).code, 1, 'existing file: exit 1');
assert.strictEqual(fs.readFileSync(planPath, 'utf8'), before, 'existing file untouched');
// No device file: `unknown` in the name, `—` in the field.
fs.rmSync(path.join(HOME, '.claude', 'device'));
x = run(['--route', 'execute', '--slug', 'beta', '--session', 'sess-1']);
assert.ok(x.out.trim().endsWith(`2026-11-29-1000-unknown-beta.md`), `no device: ${x.out}${x.err}`);
const e = fs.readFileSync(x.out.trim(), 'utf8');
assert.ok(e.includes('- Device: —') && e.includes('- Plan: yes · Execute: sdd · Merge: auto'), e);
fs.writeFileSync(path.join(HOME, '.claude', 'device'), 'mbp\n');
// Batch: subagents attributed to specs by the top subagent's description; verify and merge rows by the conductor.
x = run(['--route', 'batch', '--slug', 'alpha', '--slug', 'beta', '--session', 'sess-1',
  '--result', 'alpha=merged', '--result', 'beta=failed: tests', '--group', 'alpha=together', '--group', 'beta=alone',
  '--fixed', 'beta', '--push', 'not pushed: owner chose no push']);
assert.strictEqual(x.code, 0, `batch: exit 0, got ${x.code}: ${x.err}`);
assert.ok(x.out.trim().endsWith(path.join('docs', 'runs', '2026-11-29-1000-mbp-batch.md')), `batch: ${x.out}`);
const b = fs.readFileSync(x.out.trim(), 'utf8');
const sec = (name) => b.split(/^## /m).find((s) => s.startsWith(name + '\n'));
for (const line of ['# Run record: batch', '- Route: Batch run', '- Side by side: 2', '- Push: not pushed: owner chose no push',
  '- Tokens: input 34, output 181, cache read 6600, cache write 750, thinking 12'])
  assert.ok(b.split('\n').includes(line), `batch: missing "${line}"`);
const al = sec('alpha').split('\n');
for (const line of ['- Group: Together', '- Result: merged', '- Spec fact corrected: no', '- Tokens: 8518',
  '| plan | subagent: alpha plan | claude-opus-5-5 | high | general-purpose | 5m 0s | 5 | 100 | 2000 | 300 | 40 |',
  '| execute | subagent: alpha execute | claude-opus-5-5 | high | general-purpose | 14m 0s | 6 | 200 | 4000 | 500 | 60 |',
  '| execute | subagent: Implement Task 1 | claude-sonnet-5-5 | medium | general-purpose | 8m 0s | 7 | 300 | 1000 | 100 | 30 |',
  '| verify | conductor | — | — | — | 2m 0s | — | — | — | — | — |',
  '| merge | conductor | — | — | — | 2m 0s | — | — | — | — | — |',
]) assert.ok(al.includes(line), `alpha: missing "${line}" in:\n${al.join('\n')}`);
const be = sec('beta').split('\n');
for (const line of ['- Group: Alone', '- Result: failed: tests', '- Spec fact corrected: yes', '- Tokens: 132',
  '| execute | subagent: beta execute | claude-haiku-4-5 | — | Explore | 0m 30s | 2 | 20 | 100 | 10 | — |',
  '| verify | conductor | — | — | — | — | — | — | — | — | — |',
  '| merge | conductor | — | — | — | — | — | — | — | — | — |',
]) assert.ok(be.includes(line), `beta: missing "${line}" in:\n${be.join('\n')}`);
assert.ok(sec('Other subagents')?.includes('| — | subagent: Spec review |'), 'unattributed subagent listed under Other');
assert.ok(sec('Other subagents').split('\n').includes('| — | subagent: — | claude-opus-5-5 | high | — | 1m 0s | 1 | 1 | 1 | 1 | — |'),
  `a subagent without .meta.json: ${sec('Other subagents')}`);
assert.ok(!sec('alpha').includes('Spec review') && !sec('alpha').includes('alpha-2'), 'alpha-2 command is not alpha\'s');
// Execute route: verify and merge rows by the session.
x = run(['--route', 'execute', '--slug', 'alpha', '--session', 'sess-1', '--result', 'merged', '--out', path.join(T, 'e.md')]);
const ex = fs.readFileSync(path.join(T, 'e.md'), 'utf8').split('\n');
assert.ok(ex.includes('| verify | session | — | — | — | 2m 0s | — | — | — | — | — |'), ex.join('\n'));
assert.ok(ex.includes('| merge | session | — | — | — | 2m 0s | — | — | — | — | — |'), ex.join('\n'));
console.log('PASS'); // keep last; Task 2 inserts its assertions above this line
