// Shared by the Drift hook tests: a sandbox per test file, so files run in parallel under `node --test` share nothing. Needs node and git.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const DRIFT = path.join(__dirname, '..', 'hooks', 'drift.cjs');

// A throwaway T with HOME under it, and the git helpers bound to it; session() leaves its last lines on the box.
function sandbox(prefix) {
  const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `${prefix}-`)));
  process.on('exit', () => fs.rmSync(T, { recursive: true, force: true }));

  const env = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
  delete env.CLAUDE_PROJECT_DIR; // the session running this test may set it
  const HOME = path.join(T, 'home'); // holds .claude/device; USERPROFILE is what os.homedir() reads on Windows
  fs.mkdirSync(path.join(HOME, '.claude'), { recursive: true });
  env.HOME = env.USERPROFILE = HOME;
  const sh = (cwd, ...args) => execFileSync('git', args, { cwd, env, stdio: 'ignore' });
  const commit = (dir, file) => { fs.writeFileSync(path.join(dir, file), file); sh(dir, 'add', file); sh(dir, 'commit', '-q', '-m', file); };

  // A bare remote with one commit on main, and a clone of it at <parent>/<name>, in sync.
  let n = 0;
  function clone(name, parent = T) {
    const bare = path.join(T, `remote-${++n}.git`);
    sh(T, 'init', '-q', '--bare', '-b', 'main', bare);
    const dir = path.join(parent, name);
    fs.mkdirSync(parent, { recursive: true });
    sh(T, 'clone', '-q', bare, dir);
    commit(dir, 'a.txt');
    sh(dir, 'push', '-q', '-u', 'origin', 'main');
    sh(dir, 'remote', 'set-head', 'origin', 'main');
    return dir;
  }
  // Another device pushes one commit to <branch>.
  function advance(dir, branch = 'main') {
    const other = path.join(T, `other-${++n}`);
    sh(T, 'clone', '-q', '-b', branch, execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: dir, encoding: 'utf8' }).trim(), other);
    commit(other, `b${n}.txt`);
    sh(other, 'push', '-q');
  }

  const box = { T, HOME, env, DRIFT, sh, commit, clone, advance, session };
  // Returns the Drift report, or null; the Device line, always first and for the agent only, goes to box.lastDevice,
  // the Repo line, always second, to box.lastRepo; the Session title reminder, always third and for the agent only, is checked here.
  function session(cwd, source) {
    const r = spawnSync('node', [DRIFT, '--session'], { input: JSON.stringify({ hook_event_name: 'SessionStart', cwd, source }), env, encoding: 'utf8' });
    assert.strictEqual(r.status, 0, `drift --session exited ${r.status}: ${r.stderr}`);
    const out = JSON.parse(r.stdout);
    const [first, repo, title, ...rest] = out.hookSpecificOutput.additionalContext.split('\n');
    assert.ok(first.startsWith('Device: '), `no Device line first:\n${out.hookSpecificOutput.additionalContext}`);
    assert.ok(repo.startsWith('Repo: '), `no Repo line second:\n${out.hookSpecificOutput.additionalContext}`);
    assert.ok(title.startsWith('Session title: ') && title.includes('set_session_title'), `no Session title reminder third:\n${out.hookSpecificOutput.additionalContext}`);
    box.lastDevice = first;
    box.lastRepo = repo;
    box.lastTitle = title;
    const text = rest.join('\n') || null;
    assert.strictEqual(!!out.systemMessage, !!text, 'owner sees a report exactly when the agent does');
    if (text) assert.ok(!/Per global\.md|Device: |Repo: |Session title: |Lead session/.test(out.systemMessage), `owner sees the facts only:\n${out.systemMessage}`);
    box.lastOwner = out.systemMessage;
    return text;
  }
  return box;
}

// A block where a Drift rule applies ends with this line, naming the repo's policies; global.md holds the rules themselves.
const POINTER = "Per global.md, act on this as its Drift rules say; this repo's Push policy is ";
function expect(text, has, policy, what) { // policy: '<push> <pull>' when a Drift rule applies, else false
  assert.ok(text, `${what}: no output`);
  for (const h of has) assert.ok(text.includes(h), `${what}: missing "${h}" in:\n${text}`);
  if (!policy) return assert.ok(!text.includes('Per global.md'), `${what}: no Drift rule applies, yet:\n${text}`);
  const [push, pull] = policy.split(' ');
  assert.ok(text.includes(`${POINTER}${push} and its Pull policy is ${pull}.`), `${what}: Push policy ${push} and Pull policy ${pull} not named:\n${text}`);
}

// Fake CLIs in <bin>: each answers by the first rule in its fake.json whose `match` (a regex) matches its arguments joined by spaces, and logs them to calls.jsonl.
const FAKE = `#!/usr/bin/env node
const fs = require('fs'), path = require('path');
const cli = path.basename(__filename), args = process.argv.slice(2);
fs.appendFileSync(path.join(__dirname, 'calls.jsonl'), JSON.stringify([cli, ...args]) + '\\n');
const rule = (JSON.parse(fs.readFileSync(path.join(__dirname, 'fake.json'), 'utf8'))[cli] || []).find((r) => new RegExp(r.match).test(args.join(' ')));
if (!rule) { process.stderr.write('fake ' + cli + ': no rule for ' + args.join(' ')); process.exit(99); }
process.stdout.write(rule.out || ''); process.stderr.write(rule.err || ''); process.exit(rule.code || 0);
`;
const fakeClis = (bin, names) => { for (const cli of names) fs.writeFileSync(path.join(bin, cli), FAKE, { mode: 0o755 }); };

module.exports = { sandbox, expect, fakeClis };
