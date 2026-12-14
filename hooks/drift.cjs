#!/usr/bin/env node
// The entry for the kit's hook commands and the `drift` command: it only dispatches, reading a hook's JSON on stdin.
//   --session  SessionStart hook: hooks/drift-check.cjs, with hooks/audit-due.cjs's reminders, headed by hooks/session-title.cjs.
//              Its matcher leaves out compact: the session already had its report when it started.
//   --prompt   UserPromptSubmit hook: hooks/session-title.cjs's reminder, then hooks/context-size.cjs's.
//   --tool     PostToolUse hook on Bash: hooks/context-size.cjs's reminder alone, for a turn with no prompt to carry it, such as a Batch run.
//   --stop     Stop hook: hooks/language-check.cjs.
//   (no args)  the `drift` command: hooks/drift-check.cjs.
const fs = require('fs');
const check = require('./drift-check.cjs');
const audit = require('./audit-due.cjs');
const title = require('./session-title.cjs');
const context = require('./context-size.cjs');
const language = require('./language-check.cjs');

const hook = () => { try { return JSON.parse(fs.readFileSync(0, 'utf8')); } catch { return {}; } };

if (process.argv[2] === '--session') { // a check that broke or ran out of time is Unknown, never silence
  const input = hook();
  // Written synchronously: the deadline below exits right after. The Device and Session title lines are for the agent only.
  const emit = (text) => {
    const head = title.head(input.source);
    const out = { hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: text ? `${head}\n${text}` : head } };
    if (text) out.systemMessage = check.zh(text, audit.ZH);
    fs.writeSync(1, JSON.stringify(out));
  };
  setTimeout(() => { emit(check.unknown(`it did not finish within ${check.SESSION_DEADLINE / 1000}s`)); process.exit(0); }, check.SESSION_DEADLINE);
  check.session(input, audit.notes).then(emit, (e) => emit(check.unknown(`the check itself failed (${e.message})`)))
    .finally(() => process.exit(0)); // emit wrote synchronously; a timed-out Rule audit's git calls must not outlive it
} else if (process.argv[2] === '--prompt') {
  console.log(title.PROMPT + context.compactNote(hook()));
} else if (process.argv[2] === '--tool') {
  const note = context.compactNote(hook()).trim();
  if (note) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: note } }));
} else if (process.argv[2] === '--stop') {
  const note = language.stopNote(hook());
  if (note) console.log(note);
} else {
  check.cli().then((code) => { process.exitCode = code; }, (e) => { console.error(`drift: Unknown, the check failed: ${e.message}`); process.exitCode = 2; });
}
