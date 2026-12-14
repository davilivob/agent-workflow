// Runs bin/channel.cjs against fake `gh` and `tea` first on PATH and checks what it prints, its exit code and the exact arguments each CLI got. Needs node and git.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

// shortcut: node cannot spawn a .cmd fake without a shell, so the fakes run only where a script with a #! line is executable; add .exe fakes when a Windows device must run this.
if (process.platform === 'win32') { console.log('channel.test.cjs: skipped on Windows'); process.exit(0); }

const CHANNEL = path.join(__dirname, '..', 'bin', 'channel.cjs');
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'channel-')));
process.on('exit', () => fs.rmSync(T, { recursive: true, force: true }));

// The fakes: each answers by the first rule in fake.json whose `match` (a regex) matches its arguments joined by spaces, and logs them to calls.jsonl.
const BIN = path.join(T, 'fakebin');
fs.mkdirSync(BIN);
const FAKE = `#!/usr/bin/env node
const fs = require('fs'), path = require('path');
const cli = path.basename(__filename), args = process.argv.slice(2);
fs.appendFileSync(path.join(__dirname, 'calls.jsonl'), JSON.stringify([cli, ...args]) + '\\n');
const rule = (JSON.parse(fs.readFileSync(path.join(__dirname, 'fake.json'), 'utf8'))[cli] || []).find((r) => new RegExp(r.match).test(args.join(' ')));
if (!rule) { process.stderr.write('fake ' + cli + ': no rule for ' + args.join(' ')); process.exit(99); }
process.stdout.write(rule.out || ''); process.stderr.write(rule.err || ''); process.exit(rule.code || 0);
`;
for (const cli of ['gh', 'tea']) fs.writeFileSync(path.join(BIN, cli), FAKE, { mode: 0o755 });
const EMPTY = path.join(T, 'empty');
fs.mkdirSync(EMPTY);

const LOGINS = JSON.stringify([{ name: 'other', url: 'https://x.org' }, { name: 'work', url: 'https://Git.Example.com' }, { name: 'port', url: 'https://git.example.com:3000/' }]);
function fake(rules) {
  fs.writeFileSync(path.join(BIN, 'fake.json'), JSON.stringify({ ...rules, tea: [...(rules.tea || []), { match: '^logins list -o json$', out: LOGINS }] }));
  fs.rmSync(path.join(BIN, 'calls.jsonl'), { force: true });
}
const calls = () => { try { return fs.readFileSync(path.join(BIN, 'calls.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { return []; } };
const out = (s) => (typeof s === 'string' ? s : JSON.stringify(s));

function repo(name, url) {
  const d = path.join(T, name);
  fs.mkdirSync(d);
  execFileSync('git', ['init', '-q'], { cwd: d });
  if (url) execFileSync('git', ['remote', 'add', 'origin', url], { cwd: d });
  return d;
}
const GH = repo('gh', 'git@github.com:me/kit.git');
const GT = repo('gt', 'https://git.example.com/team/app.git');
const NONE = repo('none', null);

function run(args, cwd = GH, PATH = `${BIN}${path.delimiter}${process.env.PATH}`) {
  const r = spawnSync(process.execPath, [CHANNEL, ...args], { cwd, env: { ...process.env, PATH }, encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
}
function ok(args, cwd) {
  const r = run(args, cwd);
  assert.strictEqual(r.code, 0, `${args.join(' ')}: ${r.err}`);
  return r.out;
}
function unknown(args, cwd, PATH) {
  const r = run(args, cwd, PATH);
  assert.strictEqual(r.code, 1, `${args.join(' ')} should be Unknown: ${r.out}${r.err}`);
  assert.match(r.err, /^Unknown: /);
  return r.err;
}

const BODY = path.join(T, 'body.md');
fs.writeFileSync(BODY, 'From: me/kit @ abc1234\n\nIt\'s "quoted" & $(not run)\n');
const BODY_TEXT = fs.readFileSync(BODY, 'utf8');

// GitHub: each subcommand, and the exact arguments gh gets.
fake({ gh: [
  { match: '^issue list ', out: out([{ number: 4, createdAt: '2026-12-01T00:00:00Z', title: 'a', body: 'b', url: 'u' }]) },
  { match: '^issue view 7 ', out: out({ state: 'CLOSED' }) },
  { match: '^issue view 8 ', out: out({ state: 'OPEN' }) },
  { match: '^repo view ', out: out({ nameWithOwner: 'me/kit' }) },
  { match: '^issue create ', out: 'https://github.com/me/kit/issues/9\n' },
  { match: '^issue comment ', out: 'https://github.com/me/kit/issues/7#issuecomment-1\n' },
  { match: '^issue close ', out: '✓ Closed issue #7\n' },
] });
assert.deepStrictEqual(JSON.parse(ok(['list'])), [{ number: 4, createdAt: '2026-12-01T00:00:00Z', title: 'a', body: 'b' }]);
ok(['list', '--limit', '5']);
assert.strictEqual(ok(['state', '7']), 'closed\n');
assert.strictEqual(ok(['state', '8']), 'open\n');
assert.strictEqual(ok(['check']), '');
assert.strictEqual(ok(['create', '--title', 'Do "it"', '--body-file', BODY]), 'https://github.com/me/kit/issues/9\n');
assert.strictEqual(ok(['comment', '7', '--body-file', BODY]), 'https://github.com/me/kit/issues/7#issuecomment-1\n');
assert.strictEqual(ok(['close', '7', '--body-file', BODY]), '');
assert.deepStrictEqual(calls(), [
  ['gh', 'issue', 'list', '-R', 'me/kit', '--state', 'open', '--limit', '200', '--json', 'number,createdAt,title,body'],
  ['gh', 'issue', 'list', '-R', 'me/kit', '--state', 'open', '--limit', '5', '--json', 'number,createdAt,title,body'],
  ['gh', 'issue', 'view', '7', '-R', 'me/kit', '--json', 'state'],
  ['gh', 'issue', 'view', '8', '-R', 'me/kit', '--json', 'state'],
  ['gh', 'repo', 'view', 'me/kit', '--json', 'nameWithOwner'],
  ['gh', 'issue', 'create', '-R', 'me/kit', '--title', 'Do "it"', '--body-file', BODY],
  ['gh', 'issue', 'comment', '7', '-R', 'me/kit', '--body-file', BODY],
  ['gh', 'issue', 'close', '7', '-R', 'me/kit', '--comment', BODY_TEXT],
]);

// Gitea: the login whose URL is origin's host, `index`/`created` renamed, close as a comment then a close.
const W = ['-r', 'team/app', '-l', 'work'];
fake({ tea: [
  { match: '^issues list .* -f index,created,title,body$', out: out([{ index: '12', created: '2026-12-08T08:28:05Z', title: 't', body: 'b' }]) },
  { match: '^issues list .* -f index$', out: '[]' },
  { match: '^issues 7 ', out: out({ index: 7, state: 'closed' }) },
  { match: '^issues create ', out: '#13 Do it (open)\nhttps://git.example.com/team/app/issues/13\n' },
  { match: '^comments add ', out: 'a comment, no URL\n' },
  { match: '^issues close ', out: '' },
] });
assert.deepStrictEqual(JSON.parse(ok(['list'], GT)), [{ number: 12, createdAt: '2026-12-08T08:28:05Z', title: 't', body: 'b' }]);
assert.strictEqual(ok(['state', '7'], GT), 'closed\n');
assert.strictEqual(ok(['check'], GT), '');
assert.strictEqual(ok(['create', '--title', 'Do it', '--body-file', BODY], GT), 'https://git.example.com/team/app/issues/13\n');
assert.strictEqual(ok(['comment', '7', '--body-file', BODY], GT), 'a comment, no URL\n');
assert.strictEqual(ok(['close', '7', '--body-file', BODY], GT), '');
const L = ['tea', 'logins', 'list', '-o', 'json'];
assert.deepStrictEqual(calls(), [
  L, ['tea', 'issues', 'list', ...W, '--state', 'open', '--limit', '200', '-o', 'json', '-f', 'index,created,title,body'],
  L, ['tea', 'issues', '7', ...W, '--comments=false', '-o', 'json'],
  L, ['tea', 'issues', 'list', ...W, '--state', 'open', '--limit', '1', '-o', 'json', '-f', 'index'],
  L, ['tea', 'issues', 'create', ...W, '-t', 'Do it', '--description-file', BODY],
  L, ['tea', 'comments', 'add', '7', ...W, '-d', BODY_TEXT],
  L, ['tea', 'comments', 'add', '7', ...W, '-d', BODY_TEXT], ['tea', 'issues', 'close', '7', ...W],
]);

// --repo: owner/repo stays on this repo's host; host/owner/repo and an origin URL name the host. Never the other CLI.
fake({ gh: [{ match: '^repo view ', out: '{}' }], tea: [{ match: '^issues list ', out: '[]' }] });
ok(['check', '--repo', 'other/thing'], GT);
ok(['check', '--repo', 'other/thing'], GH);
ok(['check', '--repo', 'github.com/a/b'], GT);
ok(['check', '--repo', 'https://github.com/a/c.git'], GT);
ok(['check', '--repo', 'ssh://git@git.example.com:2222/a/d.git'], GH);
ok(['check', '--repo', 'git.example.com/a/e'], NONE);
ok(['check', '--repo', 'https://git.example.com:3000/a/f.git'], NONE); // an https port is part of the login's host
assert.deepStrictEqual(calls().filter((c) => c[1] !== 'logins').map((c) => `${c[0]} ${c[c.indexOf(c[0] === 'gh' ? 'view' : '-r') + 1]}${c[0] === 'tea' ? ` ${c[c.indexOf('-l') + 1]}` : ''}`),
  ['tea other/thing work', 'gh other/thing', 'gh a/b', 'gh a/c', 'tea a/d work', 'tea a/e work', 'tea a/f port']);

// Unknown: no origin, no tea login for the host, a CLI not installed, a CLI failing, output that is not JSON.
fake({ gh: [{ match: '^issue view 5 ', code: 1, err: 'GraphQL: Could not resolve to an issue (repository.issue)\n' }, { match: '^issue list ', out: 'not json' }] });
assert.match(unknown(['list'], NONE), /no origin/);
assert.match(unknown(['list', '--repo', 'a/b'], NONE), /no origin/);
const nologin = unknown(['state', '3', '--repo', 'git.nowhere.io/a/b'], GH);
assert.match(nologin, /no tea login for git\.nowhere\.io/);
assert.ok(nologin.includes('install tea, then: tea login add --name git.nowhere.io --url https://git.nowhere.io --token <token>'), nologin);
assert.match(unknown(['list', '--repo', 'github.com/a/b'], GH, EMPTY), /gh is not installed/);
const notea = unknown(['list', '--repo', 'git.example.com/a/b'], GH, EMPTY);
assert.match(notea, /tea is not installed/);
assert.match(notea, /tea login add --name git\.example\.com/);
assert.match(unknown(['state', '5']), /Could not resolve to an issue/);
assert.match(unknown(['list']), /did not print JSON/);
// Output that parses but says nothing usable: never an empty list or a state.
fake({ gh: [{ match: '^issue list ', out: '{"message":"rate limited"}' }, { match: '^issue view ', out: '{}' }],
  tea: [{ match: '^comments add ', out: '' }, { match: '^issues close ', code: 1, err: 'Error: 500\n' }] });
assert.match(unknown(['list']), /did not print a list/);
assert.match(unknown(['state', '5']), /neither open nor closed/);
// Gitea's close failing after its comment: say the comment is posted, so a retry does not post it twice.
assert.match(unknown(['close', '7', '--body-file', BODY], GT), /Error: 500\nthe comment is already on #7: close it with tea issues close 7 -r team\/app -l work/);

// Usage errors: exit 2, and no CLI called.
fake({});
for (const args of [[], ['open'], ['state'], ['state', 'abc'], ['state', '0'], ['state', '1', '2'], ['list', '7'], ['list', '--limit', '0'],
  ['list', '--title', 'x'], ['create', '--title', 'x'], ['create', '--body-file', BODY], ['comment', '7'], ['close', '--body-file', BODY],
  ['comment', '7', '--body-file', path.join(T, 'missing.md')], ['check', '--repo'], ['check', '--repo', 'not a repo']]) {
  assert.strictEqual(run(args).code, 2, `${JSON.stringify(args)} should be a usage error`);
}
assert.deepStrictEqual(calls(), []);

console.log('channel.test.cjs: all passed');
