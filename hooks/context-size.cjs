// Context size: once per step the session's Context size crosses (~/.claude/compact-state.json), a reminder to make a Compact proposal.
// Loading it runs nothing.
const fs = require('fs');
const os = require('os');
const path = require('path');
const transcripts = require('../lib/transcript.cjs');

// Context size: the tokens the session's last model call was sent, read from its transcript.
// Past the threshold, one step per COMPACT_STEP tokens; the agent is told once per step, so the step told is kept per session.
const COMPACT_AT = 150000;
const COMPACT_STEP = 50000; // /drain's Context limit (200k) must stay one of these steps: the line names only the step, so change both together
const COMPACT_STATE = path.join(os.homedir(), '.claude', 'compact-state.json');
// The Context size of the main thread's last model call within the transcript's tail, or null.
function contextSize(transcript) {
  const u = transcripts.tail(transcript).findLast((e) => e.type === 'assistant' && !e.isSidechain && e.message?.usage)?.message.usage;
  return u ? transcripts.contextSize(u) : null;
}
// The line for the agent when the Context size enters a step not told yet; '' otherwise.
// Silent, not Unknown, when anything cannot be read: a reminder, not a check, and it would repeat at every prompt and Bash call.
function compactNote(hook) {
  // A subagent's tool call has the session's id and an agent_id: its context would get the reminder and use up the step.
  if (!hook.session_id || !hook.transcript_path || hook.agent_id) return '';
  let size;
  try { size = contextSize(hook.transcript_path); } catch { return ''; }
  if (size === null) return '';
  const step = size < COMPACT_AT ? 0 : Math.floor((size - COMPACT_AT) / COMPACT_STEP) + 1;
  let state = {};
  try { state = JSON.parse(fs.readFileSync(COMPACT_STATE, 'utf8')); } catch {}
  const told = state[hook.session_id] || 0;
  delete state[hook.session_id]; // re-added last, so slice(-200) drops the sessions idle longest (session ids are never integer-like)
  state[hook.session_id] = step; // a smaller step, after a compact, lets the next crossing be told again
  // shortcut: two sessions writing at once can drop one's entry, which is then told its step again; lock the file if that ever annoys.
  try { fs.writeFileSync(COMPACT_STATE, JSON.stringify(Object.fromEntries(Object.entries(state).slice(-200)))); } catch {}
  if (step <= told) return '';
  return `\nContext size: ${Math.round(size / 1000)}k tokens, past ${(COMPACT_AT + (step - 1) * COMPACT_STEP) / 1000}k. ` +
    'Per global.md, make a Compact proposal at the end of your reply once the work reaches a natural break, never mid-task.';
}

module.exports = { compactNote };
