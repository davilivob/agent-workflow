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

// What the app adds is not the owner's: a Brief is no Owner message; a message under a <system-reminder>, sent mid-turn or with a paste is, without the added part.
const human = { origin: { kind: 'human' } };
const SR = '<system-reminder>\nYou are in a git worktree: start the migration.\n</system-reminder>\n';
const BRIEF = 'Background (from the session that started this one): the owner said: drop the old table';
const queued = (ts, prompt, kind) => ({ type: 'attachment', isSidechain: false, timestamp: T_(ts), attachment: { type: 'queued_command', commandMode: 'prompt', prompt, origin: { kind } } });
const picked = (ts, id, answers) => u(ts, result(id, 'Your questions have been answered: ...'), { toolUseResult: { questions: [], answers } });
const ask = (id) => ({ type: 'tool_use', id, name: 'AskUserQuestion', input: {} });
const says = (ts, text, extra) => a(ts, [{ type: 'text', text }], extra);
const LATE = path.join(PROJECTS, 'dispatch');
const words80 = 'a long message, '.repeat(8) + 'and its last words';
write(path.join(LATE, 'd1.jsonl'), [
  u('13:00:00', BRIEF),
  u('13:00:01', SR + BRIEF),
  u('13:00:02', [{ type: 'text', text: SR }, { type: 'text', text: 'fix the\nlogin page' }], human),
  u('13:00:03', SR, human),
  says('13:00:04', 'I could rename the table.'),
  says('13:00:05', 'Shall I merge alpha?'),
  a('13:00:06', [{ type: 'tool_use', id: 'b9', name: 'Bash', input: {} }]),
  u('13:00:07', 'ok', human),
  queued('13:00:08', 'then do beta', 'human'),
  queued('13:00:09', 'peer words', 'peer'),
  u('13:00:10', 'peer words', { isMeta: true, origin: { kind: 'peer' } }),
  u('13:00:11', '<task-notification>peer words</task-notification>', { origin: { kind: 'task-notification' } }),
  u('13:00:12', 'summary words', { isCompactSummary: true }),
  a('13:00:13', [ask('q1')]),
  picked('13:00:14', 'q1', { 'Delete the branch?': 'A. Delete', 'Which day?': 'Monday' }),
  u('13:00:15', words80, human),
  u('13:00:16', 'unmarked words'), // claude -p
  u('13:00:17', '<pasted_content id="ab">\npasted words </pasted_content> still pasted\n</pasted_content id="ab">\nwhat is this', human),
  u('13:00:18', '<command-message>drain</command-message>\n<command-name>/drain</command-name>\n<command-args>alpha beta</command-args>', human),
  says('13:00:19', 'Merge beta as well?'),
  u('13:00:20', 'ok then', human),
  u('13:00:21', '先不要 look，(a.b) 再說', human),
  u('13:00:22', [{ type: 'text', text: SR }, { type: 'text', text: '<!-- reply 2 -->\n> quoted words\n>\n> more quoted\n\nrun the audit\n\n<!-- reply -->\n> quoted again\n\nand sync it' }], human),
  queued('13:00:23', '<!-- reply -->\r\n> quoted words\r\n> more quoted\r\n\r\n/next', 'human'),
  u('13:00:24', '<!-- reply -->\n> quoted words', human),
]);
write(path.join(LATE, 'd1', 'subagents', 'agent-y.jsonl'), [u('13:01:00', 'subagent words', human)]);
write(path.join(LATE, 'd2.jsonl'), [u('14:00:00', 'said elsewhere', human)]);
assert.deepStrictEqual(lines(run(['prompts', '--all', '--since', T_('13:00:00')], T)).filter((l) => l.includes('\td1\t')).map((l) => l.split('\t')[2]), [
  'fix the login page', 'ok', 'then do beta', '(answer) Your questions have been answered: ...', words80.slice(0, 80), 'unmarked words', 'what is this', '/drain alpha beta', 'ok then', '先不要 look，(a.b) 再說', 'run the audit and sync it', '/next']);

// said: the owner's words alone, whatever the whitespace, whole or in part, with what they answered.
const said = (q, id = 'd1') => run(['said', '--session', id, q], T);
const found = (q, text) => assert.deepStrictEqual(said(q), { code: 0, out: text, err: '' }, q);
found('fix  the login', `${T_('13:00:02')}\nOwner: fix the login page\nThe agent, before it: (nothing)\n`);
found('ok', `${T_('13:00:07')}\nOwner: ok\nThe agent, before it: Shall I merge alpha?\n\n${T_('13:00:20')}\nOwner: ok then\nThe agent, before it: Merge beta as well?\n`);
found('then do beta', `${T_('13:00:08')}\nOwner: then do beta\nThe agent, before it: Shall I merge alpha?\n`);
found('A. Delete', `${T_('13:00:14')}\nAsked: Delete the branch?\nAnswered: A. Delete\n`);
found('and its last words', `${T_('13:00:15')}\nOwner: ${words80}\nThe agent, before it: Shall I merge alpha?\n`);
found(words80.replace(/ /g, '\n'), `${T_('13:00:15')}\nOwner: ${words80}\nThe agent, before it: Shall I merge alpha?\n`);
for (const q of ['不要look', '(a.b)再']) found(q, `${T_('13:00:21')}\nOwner: 先不要 look，(a.b) 再說\nThe agent, before it: Merge beta as well?\n`);
found('/drain alpha beta', `${T_('13:00:18')}\nOwner: /drain alpha beta\nThe agent, before it: Shall I merge alpha?\n`);
found('run the audit', `${T_('13:00:22')}\nOwner: run the audit and sync it\nThe agent, before it: Merge beta as well?\n`);
for (const q of ['quoted words', 'more quoted', 'quoted again', 'drop the old table', 'start the migration', 'Shall I merge alpha?', 'Delete the branch?', 'peer words', 'summary words', 'subagent words',
  'said elsewhere', 'unmarked words', 'pasted words', 'still pasted', 'merge alpha and beta', 'o', 'loo', 'ook', '(a-b)']) {
  assert.deepStrictEqual(said(q), { code: 1, out: '', err: '' }, q);
}
// a session id that is a path reads no file outside the projects directory
write(path.join(T, 'forged.jsonl'), [u('15:00:00', 'ok', human)]);
assert.ok(fs.existsSync(path.join(LATE, path.relative(LATE, path.join(T, 'forged.jsonl')))));
assert.strictEqual(said('ok', path.relative(LATE, path.join(T, 'forged'))).code, 2, 'a path as the session id');
assert.strictEqual(run(['said', 'ok', '--session', 'd1'], T).code, 0, 'the option after the words');
for (const args of [['said'], ['said', 'ok'], ['said', '--session', 'd1'], ['said', '--session', 'd1', ' '], ['said', '--session', 'd1', 'ok', 'then'], ['said', '--session', 'nope', 'ok']]) {
  const r = run(args, T);
  assert.strictEqual(r.code, 2, `${args.join(' ')}: ${r.err}`);
  assert.strictEqual(r.out, '');
  assert.match(r.err, /^transcripts: /);
}

// Usage errors: exit 1, nothing on stdout.
for (const [args, cwd] of [[['list'], T], [[], REPO], [['nope'], REPO], [['list', '--since', 'soon'], REPO], [['list', '--repo'], REPO], [['list', '--x'], REPO]]) {
  const r = run(args, cwd);
  assert.strictEqual(r.code, 1, `${args.join(' ')}: ${r.err}`);
  assert.strictEqual(r.out, '');
  assert.match(r.err, /^transcripts: /);
}
console.log('PASS');
