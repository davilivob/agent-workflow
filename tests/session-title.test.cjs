// Session title module: the Device and Repo lines and Session title reminder at SessionStart, and the --prompt reminders. Needs node and git.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { sandbox } = require('./helpers.cjs');
const box = sandbox('session-title'); const { T, HOME, env, DRIFT, sh, clone, session } = box;

// SessionStart.
const synced = clone('synced');
assert.strictEqual(session(synced), null, 'in sync: silent');
assert.ok(box.lastDevice.startsWith('Device: ? '), `no device file: ${box.lastDevice}`);
assert.strictEqual(box.lastRepo, 'Repo: synced', 'main checkout: the repo folder\'s name');
assert.ok(box.lastTitle.includes('[<Device code>] <repo> · <Phase> · <topic>'), `the title format names the repo:\n${box.lastTitle}`);
fs.mkdirSync(path.join(synced, 'sub'));
session(path.join(synced, 'sub'));
assert.strictEqual(box.lastRepo, 'Repo: synced', 'a subfolder: still the repo\'s name');
sh(synced, 'worktree', 'add', '-q', path.join(T, 'wt-elsewhere'), '-b', 'wt');
session(path.join(T, 'wt-elsewhere'));
assert.strictEqual(box.lastRepo, 'Repo: synced', 'a worktree: the main repo\'s name, not its own folder\'s');
fs.writeFileSync(path.join(HOME, '.claude', 'device'), 'mbp\r\n');
assert.strictEqual(session(T), null, 'not a repo: silent');
assert.strictEqual(box.lastRepo, `Repo: ${path.basename(T)}`, 'outside git: the folder\'s own name');
assert.ok(!box.lastTitle.includes('Cleared'), 'startup: no Cleared title');
session(T, 'clear');
assert.ok(box.lastTitle.includes('[<Device code>] <repo> · Cleared'), `clear: the title is Cleared until the work is known:\n${box.lastTitle}`);
{
  const r = spawnSync('node', [DRIFT, '--prompt'], { input: '{}', env, encoding: 'utf8' });
  assert.strictEqual(r.status, 0, `drift --prompt exited ${r.status}: ${r.stderr}`);
  assert.ok(r.stdout.startsWith('Session title: ') && r.stdout.includes('repo, Phase or topic') && r.stdout.includes('set_session_title'), `--prompt: no Session title reminder:\n${r.stdout}`);
  assert.ok(r.stdout.includes('Traditional Chinese'), `--prompt: no reply-language reminder:\n${r.stdout}`);
}
assert.strictEqual(box.lastDevice, 'Device: mbp', 'device file read and trimmed');
console.log('PASS');
