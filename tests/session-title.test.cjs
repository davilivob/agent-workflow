// Session title module: the Device line and Session title reminder at SessionStart, and the --prompt reminders. Needs node and git.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { sandbox } = require('./helpers.cjs');
const box = sandbox('session-title'); const { T, HOME, env, DRIFT, clone, session } = box;

// SessionStart.
assert.strictEqual(session(clone('synced')), null, 'in sync: silent');
assert.ok(box.lastDevice.startsWith('Device: ? '), `no device file: ${box.lastDevice}`);
fs.writeFileSync(path.join(HOME, '.claude', 'device'), 'mbp\r\n');
assert.strictEqual(session(T), null, 'not a repo: silent');
assert.ok(!box.lastTitle.includes('Cleared'), 'startup: no Cleared title');
session(T, 'clear');
assert.ok(box.lastTitle.includes('[<Device code>] Cleared'), `clear: the title is Cleared until the work is known:\n${box.lastTitle}`);
{
  const r = spawnSync('node', [DRIFT, '--prompt'], { input: '{}', env, encoding: 'utf8' });
  assert.strictEqual(r.status, 0, `drift --prompt exited ${r.status}: ${r.stderr}`);
  assert.ok(r.stdout.startsWith('Session title: ') && r.stdout.includes('Phase or topic') && r.stdout.includes('set_session_title'), `--prompt: no Session title reminder:\n${r.stdout}`);
  assert.ok(r.stdout.includes('Traditional Chinese'), `--prompt: no reply-language reminder:\n${r.stdout}`);
}
assert.strictEqual(box.lastDevice, 'Device: mbp', 'device file read and trimmed');
console.log('PASS');
