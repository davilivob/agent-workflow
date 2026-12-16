// Feeds `git push` and `git commit` to hooks/guard.cjs under project.md files of every shape, and to a copy of
// the Guard that cannot load lib/project.cjs. Needs node and git.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const GUARD = path.join(__dirname, '..', 'hooks', 'guard.cjs');
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'guard-policy-')));
process.on('exit', () => fs.rmSync(T, { recursive: true, force: true }));

const env = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
delete env.CLAUDE_PROJECT_DIR; // the session running this test may set it
const sh = (cwd, ...args) => execFileSync('git', args, { cwd, env, stdio: 'ignore' });

function repo(name) {
  const dir = path.join(T, name);
  fs.mkdirSync(dir);
  sh(dir, 'init', '-q', '-b', 'main');
  fs.writeFileSync(path.join(dir, 'a.txt'), 'a\n');
  sh(dir, 'add', 'a.txt');
  sh(dir, 'commit', '-q', '-m', 'init');
  return dir;
}

function hook(guardPath, input) {
  const r = spawnSync('node', [guardPath], { input: JSON.stringify(input), env, encoding: 'utf8' });
  assert.strictEqual(r.status, 0, `guard exited ${r.status}: ${r.stderr}`);
  return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput : null;
}
const bash = (guard, cwd, command) => hook(guard, { tool_name: 'Bash', tool_input: { command }, cwd })?.permissionDecision ?? 'none';
const expect = (got, want, what) => assert.strictEqual(got, want, `${what}: expected ${want}, got ${got}`);
const md = (name, text) => {
  const dir = repo(name);
  fs.mkdirSync(path.join(dir, 'docs', 'agents'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', 'agents', 'project.md'), text);
  return dir;
};

// Only `## Sync` counts.
expect(bash(GUARD, md('above', '# Project\n\n## Notes\n\nPush: auto\n\n## Sync\n\nPull: ff\n'), 'git push'), 'ask', 'a Push: auto above `## Sync` does not count');
expect(bash(GUARD, md('later', '# Project\r\n\r\n## Sync\r\n\r\nPull: ff\r\n\r\n## Later\r\n\r\nPush: auto\r\n'), 'git push'), 'ask', 'a Push: auto in the section after `## Sync` does not count');
expect(bash(GUARD, md('nosync', '# Project\n\nPush: auto\n'), 'git push'), 'ask', 'no `## Sync`: ask');
expect(bash(GUARD, md('wins', '# Project\n\nPush: auto\n\n## Sync\n\nPush: owner\n'), 'git push'), 'deny', 'the value under `## Sync` wins over one above it');
expect(bash(GUARD, md('sub', '# Project\n\n## Sync\n\n### Notes\n\nPush: auto\n'), 'git push'), 'none', 'a `### ` heading does not end `## Sync`');
expect(bash(GUARD, md('crlf', '# Project\r\n\r\n## Sync\r\n\r\nPush: auto\r\n'), 'git push'), 'none', 'CRLF: the value under `## Sync` counts');

// Fail closed: a Guard that cannot load lib/project.cjs asks at every push, saying why, and still denies what it denied by itself.
const COPY = path.join(T, 'bare', 'hooks', 'guard.cjs'); // no T/bare/lib beside it
fs.mkdirSync(path.dirname(COPY), { recursive: true }); fs.copyFileSync(GUARD, COPY);
const auto = md('auto', '# Project\n\n## Sync\n\nPush: auto\n');
expect(bash(COPY, auto, 'git push'), 'ask', 'no reader: Push: auto still asks');
expect(bash(COPY, md('owner', '# Project\n\n## Sync\n\nPush: owner\n'), 'git push'), 'ask', 'no reader: Push: owner asks too');
const reason = (guard) => hook(guard, { tool_name: 'Bash', tool_input: { command: 'git push' }, cwd: path.join(T, 'above') }).permissionDecisionReason;
assert.match(reason(COPY), /lib\/project\.cjs did not load.*may be `owner`/, 'no reader: the ask says the policy is unknown');
assert.doesNotMatch(reason(GUARD), /did not load/, 'with the reader: the ordinary ask');
expect(bash(COPY, auto, 'git push --force'), 'deny', 'no reader: a force push is still denied');
expect(bash(COPY, auto, 'git commit -m x'), 'deny', 'no reader: a pathless commit on the main checkout is still denied');
console.log('PASS');
