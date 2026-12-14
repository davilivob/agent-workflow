// Context size module: the Compact proposal reminder on --prompt and --tool. Needs node.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { sandbox } = require('./helpers.cjs');
const box = sandbox('context-size'); const { T, HOME, env, DRIFT } = box;

{ // Compact proposal: told once per step the Context size crosses, per session.
  const transcript = path.join(T, 'transcript.jsonl');
  const at = (tokens, extra = {}) => JSON.stringify({ type: 'assistant', ...extra,
    message: { usage: { input_tokens: 2, cache_read_input_tokens: tokens - 1002, cache_creation_input_tokens: 1000 } } });
  const prompt = (lines, session_id = 's1', transcript_path = transcript) => {
    if (lines) fs.writeFileSync(transcript, lines.join('\n') + '\n');
    const r = spawnSync('node', [DRIFT, '--prompt'], { input: JSON.stringify({ session_id, transcript_path }), env, encoding: 'utf8' });
    assert.strictEqual(r.status, 0, `drift --prompt exited ${r.status}: ${r.stderr}`);
    return r.stdout.includes('Context size: ') ? r.stdout.split('\n').find((l) => l.startsWith('Context size: ')) : null;
  };
  assert.strictEqual(prompt([at(149999)]), null, 'under the threshold: silent');
  assert.ok(prompt([at(149999), at(160000)])?.startsWith('Context size: 160k tokens, past 150k.'), 'first crossing: told');
  assert.strictEqual(prompt([at(190000)]), null, 'same step: told once');
  assert.ok(prompt([at(210000)])?.includes('past 200k'), 'next step: told again');
  assert.ok(prompt(null, 's2')?.includes('past 200k'), 'another session keeps its own step');
  assert.strictEqual(prompt([at(210000), at(500000, { isSidechain: true }), '{"type":"user"}']), null, 'sidechain usage and later non-usage lines are skipped');
  assert.strictEqual(prompt([at(60000)]), null, 'after a compact: silent');
  assert.ok(prompt([at(155000)])?.includes('past 150k'), 'after a compact, crossing again: told again');
  assert.strictEqual(prompt([at(300000)], 's3', path.join(T, 'missing.jsonl')), null, 'no transcript: silent');
  assert.strictEqual(prompt(['not json', '{"usage": broken'], 's4'), null, 'unreadable transcript: silent');
  fs.writeFileSync(path.join(HOME, '.claude', 'compact-state.json'), 'garbage');
  assert.ok(prompt([at(160000)], 's5')?.includes('past 150k'), 'corrupt state file: starts over');
  // --tool: the same reminder after a tool call, for a turn with no prompt; a subagent's call neither gets it nor uses it up.
  const tool = (extra = {}) => {
    const r = spawnSync('node', [DRIFT, '--tool'], { input: JSON.stringify({ session_id: 's6', transcript_path: transcript, ...extra }), env, encoding: 'utf8' });
    assert.strictEqual(r.status, 0, `drift --tool exited ${r.status}: ${r.stderr}`);
    return r.stdout;
  };
  fs.writeFileSync(transcript, at(100000) + '\n');
  assert.strictEqual(tool(), '', '--tool under the threshold: no output');
  fs.writeFileSync(transcript, at(260000) + '\n');
  assert.strictEqual(tool({ agent_id: 'a1' }), '', '--tool in a subagent: silent');
  const out = JSON.parse(tool()).hookSpecificOutput;
  assert.strictEqual(out.hookEventName, 'PostToolUse');
  assert.ok(out.additionalContext.startsWith('Context size: 260k tokens, past 250k.'), `--tool: ${out.additionalContext}`);
  assert.strictEqual(tool(), '', '--tool, same step: told once');
  fs.writeFileSync(transcript, at(160000) + '\n' + 'x'.repeat(2 << 20) + '\n' + at(310000) + '\n');
  assert.ok(JSON.parse(tool()).hookSpecificOutput.additionalContext.includes('past 300k'), 'a transcript longer than the tail: its last usage line is read');
}
console.log('PASS');
