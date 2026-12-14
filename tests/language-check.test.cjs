// Language check module: the --stop hook. Needs node.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { sandbox } = require('./helpers.cjs');
const box = sandbox('language-check'); const { T, env, DRIFT } = box;

// --stop: blocks a turn whose replies hold an English paragraph; Chinese with glossary terms and code passes; never loops.
{
  const tx = path.join(T, 'stop.jsonl');
  const ent = (type, content, extra = {}) => JSON.stringify({ type, message: { role: type, content }, ...extra });
  const say = (text) => ent('assistant', [{ type: 'text', text }]);
  const stop = (lines, extra = {}) => {
    fs.writeFileSync(tx, lines.join('\n') + '\n');
    const r = spawnSync('node', [DRIFT, '--stop'], { input: JSON.stringify({ session_id: 'st', transcript_path: tx, ...extra }), env, encoding: 'utf8' });
    assert.strictEqual(r.status, 0, `drift --stop exited ${r.status}: ${r.stderr}`);
    return r.stdout.trim() ? JSON.parse(r.stdout) : null;
  };
  const EN = 'I added the Stop hook to the kit and every test passes now, so this is ready to merge.';
  const ZH = '我在 `drift.cjs` 加了 Stop hook，setup.sh 會安裝它，Guard 和 Drift check 不受影響。\n\n```js\nconst english = (text) => text.split(/\\n/).find(Boolean); // plenty of English words here\n```';
  const tool = ent('user', [{ type: 'tool_result', content: 'x' }]);
  assert.strictEqual(stop([ent('user', 'hi'), say(ZH)]), null, 'Chinese with glossary terms and code: passes');
  const b = stop([ent('user', 'hi'), say(EN), tool, say(ZH)]);
  assert.strictEqual(b?.decision, 'block', 'an English progress note mid-turn: blocked');
  assert.ok(b.reason.includes('I added the Stop hook') && b.reason.includes('繁體中文'), `reason: ${b.reason}`);
  assert.ok(b.reason.includes('do not re-send') && !b.reason.includes('re-send your reply'), `a note, the reply in Chinese: keep the reply: ${b.reason}`);
  assert.ok(stop([ent('user', 'hi'), say(ZH), tool, say(EN)])?.reason.includes('re-send your reply'), 'the final reply in English: re-send it');
  const two = ent('assistant', [{ type: 'text', text: EN }, { type: 'text', text: ZH }]);
  assert.ok(stop([ent('user', 'hi'), say(ZH), tool, two])?.reason.includes('re-send your reply'), 'English in an earlier block of the final reply: re-send it');
  const EN2 = 'The final reply itself is written in English words from start to end here.';
  assert.ok(stop([ent('user', 'hi'), say(EN), tool, say(EN2)])?.reason.includes('The final reply itself'), 'both English: the quote is from the reply to re-send');
  const fed = ent('user', 'Stop hook feedback:\nLanguage: …', { isMeta: true });
  const meta = ent('user', 'Another Claude session sent a message', { isMeta: true });
  assert.strictEqual(stop([ent('user', 'hi'), say(EN), tool, say(ZH), fed, say(ZH), meta, say(ZH)]), null, 'a note already sent back: not again after a meta message');
  assert.strictEqual(stop([ent('user', 'hi'), say(ZH), fed, say(EN)])?.decision, 'block', 'English after the block: checked');
  const link = '規格在 [spec](.scratch/some-long-feature-name/with/many/english/words/in/the/path/spec.md)，已經 commit。';
  assert.strictEqual(stop([ent('user', 'hi'), say(link)]), null, 'a link target is a path: passes');
  const table = '| Group | Slug | What it is about | Merge |\n| --- | --- | --- | --- |\n| Needs a plan | hook-modules | one reader for project values | ask |\n\n' + ZH;
  assert.strictEqual(stop([ent('user', 'hi'), say(table)]), null, 'a table with English labels: passes');
  assert.strictEqual(stop([say(EN), ent('user', '好'), say(ZH)]), null, 'English before the last prompt: not this turn');
  assert.strictEqual(stop([ent('user', 'hi'), say(EN)], { stop_hook_active: true }), null, 'already sent back once: no loop');
  assert.strictEqual(stop([ent('user', 'hi'), say('OK, done.')]), null, 'a short English line: passes');
  const commits = '- `d1a2ab1` [reply-language] Language check: a Stop hook sends back a turn whose reply holds an English paragraph\nd1a2ab2 [x] Another commit message written in plain English words here\n\n' + ZH;
  assert.strictEqual(stop([ent('user', 'hi'), say(commits)]), null, 'a commit list keeps its English messages: passes');
  assert.strictEqual(stop([ent('user', 'hi'), say(ZH)], { last_assistant_message: EN })?.decision, 'block', 'last_assistant_message is checked too');
  assert.strictEqual(stop(['garbage'], { transcript_path: path.join(T, 'none.jsonl') }), null, 'no transcript: silent');
}
console.log('PASS');
