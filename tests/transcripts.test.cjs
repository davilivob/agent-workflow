// Runs bin/transcripts.cjs on hand-written transcripts under a throwaway home and checks what it prints. Needs node and git.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const TRANSCRIPTS = path.join(__dirname, '..', 'bin', 'transcripts.cjs');
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'transcripts-')));
process.on('exit', () => fs.rmSync(T, { recursive: true, force: true }));

const HOME = path.join(T, 'home'); // USERPROFILE is what os.homedir() reads on Windows
const env = { ...process.env, HOME, USERPROFILE: HOME };
const PROJECTS = path.join(HOME, '.claude', 'projects');
const REPO = path.join(T, 'my repo_v1.2'); // a space, a `_` and a `.`: each becomes `-`
const OTHER = path.join(T, 'other');
for (const d of [REPO, OTHER]) { fs.mkdirSync(d); execFileSync('git', ['init', '-q'], { cwd: d, env, stdio: 'ignore' }); }

function run(args, cwd = REPO) {
  const r = spawnSync('node', [TRANSCRIPTS, ...args], { cwd, env, encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
}
const lines = (r) => { assert.strictEqual(r.code, 0, r.err); return r.out.split('\n').filter(Boolean); };

// No ~/.claude/projects at all: nothing, exit 0.
for (const sub of ['list', 'prompts', 'skills']) assert.deepStrictEqual(lines(run([sub])), []);
assert.deepStrictEqual(lines(run(['list', '--all'], T)), []);

// The fixture.
const enc = (p) => p.replace(/[^A-Za-z0-9-]/g, '-');
const DIR = path.join(PROJECTS, enc(REPO));
assert.ok(DIR.endsWith('-my-repo-v1-2'), DIR); // not only what enc() says
fs.mkdirSync(path.join(PROJECTS, 'an-empty-project'), { recursive: true });
const WT = path.join(PROJECTS, `${enc(REPO)}--claude-worktrees-alpha`);
const ELSE = path.join(PROJECTS, enc(OTHER));
const LOOKALIKE = path.join(PROJECTS, `${enc(REPO)}-2`); // another repo whose path starts the same
const T_ = (hms) => `2026-11-29T${hms}.000Z`;
const u = (ts, content, extra = {}) => ({ type: 'user', isSidechain: false, timestamp: T_(ts), message: { role: 'user', content }, ...extra });
const a = (ts, content, extra = {}) => ({ type: 'assistant', isSidechain: false, timestamp: T_(ts), message: { role: 'assistant', content }, ...extra });
const skill = (id, name) => ({ type: 'tool_use', id, name: 'Skill', input: { skill: name } });
const result = (id, text) => [{ type: 'tool_result', tool_use_id: id, content: text }];
function write(file, records, mtime) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, records.map((e) => (typeof e === 'string' ? e : JSON.stringify(e))).join('\n') + '\n');
  if (mtime) fs.utimesSync(file, new Date(mtime), new Date(mtime));
  return file;
}
const LONG = 'x'.repeat(100);
const S1 = write(path.join(DIR, 's1.jsonl'), [
  u('10:00:00', 'fix the  header\nplease'),
  'not json', '', '{"type":"user"', '42', // broken lines, and JSON that is no record
  u('10:00:01', '<task-notification>done</task-notification>'), // injected by the system
  u('10:00:02', 'meta', { isMeta: true }),
  u('10:00:03', 'from a subagent', { isSidechain: true }),
  u('10:00:03', 'This session is being continued from a previous conversation that ran out of context.', { isCompactSummary: true, isVisibleInTranscriptOnly: true }),
  u('10:00:03', 'The app was quit while you were working. Please continue from where you left off.'),
  u('10:00:03', [{ type: 'text', text: '[Request interrupted by user]' }]),
  u('10:00:03', [{ type: 'text', text: '[Request interrupted by user for tool use]' }]),
  a('10:00:04', [{ type: 'tool_use', id: 'ask1', name: 'AskUserQuestion', input: {} }, { type: 'tool_use', id: 'b1', name: 'Bash', input: {} }]),
  u('10:00:05', result('b1', 'a tool result')),
  u('10:00:06', result('ask1', 'As recommended')),
  u('10:00:07', '<command-name>/drain</command-name>\n<command-message>drain</command-message>\n<command-args>alpha beta</command-args>'),
  u('10:00:08', '/next'), // the desktop app's form
  u('10:00:09', [{ type: 'text', text: LONG }]),
  a('10:00:10', [skill('k1', 'grilling'), skill('k2', 'superpowers:brainstorming'), { type: 'tool_use', id: 'k3', name: 'Skill', input: {} }]),
  { type: 'user', message: { role: 'user', content: 'no timestamp' } },
  { type: 'user', timestamp: T_('10:00:11') }, // no message
], T_('10:00:11'));
write(path.join(DIR, 's1', 'subagents', 'agent-x.jsonl'), [a('10:01:00', [skill('k4', 'grilling')], { isSidechain: true })]);
// A session resumed from s1: it copies s1's first message and its Skill call, then goes on.
const S2 = write(path.join(WT, 's2.jsonl'), [
  u('10:00:00', 'fix the  header\nplease'),
  a('10:00:10', [skill('k1', 'grilling')]),
  u('11:00:00', '/next again'),
  u('11:00:00', 'Try again'), // a button, sent as the owner's message
  u('11:00:00', '[Request interrupted by user] is what I saw'), // typed, not the harness's line
  u('11:00:01', '<command-name>next</command-name>'),
], T_('11:00:01'));
const OLD = write(path.join(DIR, 'old.jsonl'), [u('09:00:00', 'an old one')], '2026-11-01T00:00:00Z');
const S3 = write(path.join(ELSE, 's3.jsonl'), [u('12:00:00', 'elsewhere')]);
const S4 = write(path.join(LOOKALIKE, 's4.jsonl'), [u('12:30:00', 'a lookalike')]);
write(path.join(DIR, 'notes.txt'), ['not a transcript']);

// list: the repo and its worktree directories only, subagents' transcripts never; --all, every project; --since drops files not modified since.
assert.deepStrictEqual(lines(run(['list'])), [OLD, S1, S2].sort());
assert.deepStrictEqual(lines(run(['list', '--repo', REPO], T)), [OLD, S1, S2].sort());
assert.deepStrictEqual(lines(run(['list', '--all'], T)), [OLD, S1, S2, S3, S4].sort());
assert.deepStrictEqual(lines(run(['list', '--since', '2026-11-15'])), [S1, S2].sort());
// from a worktree of the repo, the default is still the main checkout
const LINKED = path.join(T, 'linked');
execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'x'], { cwd: REPO, env, stdio: 'ignore' });
execFileSync('git', ['worktree', 'add', '-q', LINKED], { cwd: REPO, env, stdio: 'ignore' });
assert.deepStrictEqual(lines(run(['list'], LINKED)), [OLD, S1, S2].sort());

// prompts: typed, answer and command; nothing the system injected; a copied message once; cut to 80; oldest first.
assert.deepStrictEqual(lines(run(['prompts'])), [
  `${T_('09:00:00')}\told\tan old one`,
  `${T_('10:00:00')}\ts1\tfix the header please`,
  `${T_('10:00:06')}\ts1\t(answer) As recommended`,
  `${T_('10:00:07')}\ts1\t/drain alpha beta`,
  `${T_('10:00:08')}\ts1\t/next`,
  `${T_('10:00:09')}\ts1\t${'x'.repeat(80)}`,
  `${T_('11:00:00')}\ts2\t/next again`,
  `${T_('11:00:00')}\ts2\tTry again`,
  `${T_('11:00:00')}\ts2\t[Request interrupted by user] is what I saw`,
  `${T_('11:00:01')}\ts2\t/next`,
]);
// --since drops both the old file and the earlier records of a newer one
assert.deepStrictEqual(lines(run(['prompts', '--since', T_('10:00:08')])).map((l) => l.split('\t')[2]), ['/next', 'x'.repeat(80), '/next again', 'Try again', '[Request interrupted by user] is what I saw', '/next']);
assert.deepStrictEqual(lines(run(['prompts', '--all'], T)).map((l) => l.split('\t')[1]).filter((s) => s === 's3' || s === 's4'), ['s3', 's4']);

// skills: owner and agent counted apart, each with its last call's timestamp; a subagent's call is the agent's; a copied call once; a plugin's name keeps its `:`.
assert.deepStrictEqual(lines(run(['skills'])), [
  `3\towner\tnext\t${T_('11:00:01')}`,
  `2\tagent\tgrilling\t${T_('10:01:00')}`,
  `1\tagent\tsuperpowers:brainstorming\t${T_('10:00:10')}`,
  `1\towner\tdrain\t${T_('10:00:07')}`,
]);
assert.deepStrictEqual(lines(run(['skills', '--since', T_('10:30:00')])), [`2\towner\tnext\t${T_('11:00:01')}`]);

// Usage errors: exit 1, nothing on stdout.
for (const [args, cwd] of [[['list'], T], [[], REPO], [['nope'], REPO], [['list', '--since', 'soon'], REPO], [['list', '--repo'], REPO], [['list', '--x'], REPO]]) {
  const r = run(args, cwd);
  assert.strictEqual(r.code, 1, `${args.join(' ')}: ${r.err}`);
  assert.strictEqual(r.out, '');
  assert.match(r.err, /^transcripts: /);
}
console.log('PASS');
