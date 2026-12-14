# hook-modules Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One reader for `project.md`'s Push/Pull policy and one for spec headers (in `lib/`), the Drift hook split into five modules behind a dispatch-only `hooks/drift.cjs`, its report pointing at `global.md` instead of copying its rules, and the hook list written once in a JSON file that `setup.sh`, `--check`, the setup test and the README all use.

**Architecture:** `lib/project.cjs` and `lib/spec.cjs` sit beside `lib/transcript.cjs`; the Guard, the Drift hook and `run-record` require them, the Guard failing closed (every push asks) when its require fails. `hooks/drift.cjs` keeps every installed command shape and only parses argv, reads the hook JSON and writes each module's output in its hook's output shape. Tests stay process-level: `tests/drift.test.cjs` is split per module with a shared `tests/helpers.cjs`, and everything runs through `node --test 'tests/*.test.cjs'`.

**Tech Stack:** Node.js (CommonJS, no dependencies, Node ≥ 22), POSIX sh, git.

**Spec:** `.scratch/hook-modules/spec.md` (body in Traditional Chinese; read it before starting).

## Global Constraints

- Work in the worktree `.claude/worktrees/hook-modules` on branch `hook-modules`; every commit message starts with `[hook-modules] ` and ends with the attribution lines the session gives. `git commit` always takes paths.
- Installed commands do not change: `node "$HOME/.claude/kit/hooks/guard.cjs"` and `node "$HOME/.claude/kit/hooks/drift.cjs" --session|--prompt|--tool|--stop`; `bin/drift` and `bin/drift.cmd` stay untouched.
- Only the line-start `Push:` and `Pull:` lines inside `## Sync` (up to the next `## ` heading) count. Allowed values: Push `ask | owner | auto` (default `ask`), Pull `ff | rebase` (default `ff`). Unreadable file, missing section or unknown value: the default. The readers never throw.
- Spec header = the lines before the first blank line, CRLF or LF.
- `tests/guard.test.cjs` and `tests/run-record.test.cjs` are not edited at all; they must pass as they are after every task.
- Drift assertions move verbatim, except (a) the `RULES` check of rule-copy phrases, replaced by a check of the Push policy, Pull policy and the `global.md` pointer line, and (b) setup needed to split shared state.
- The owner's `systemMessage` stays the same facts-only text; nothing in it changes.
- No new dependency. Each module loads without running anything; hook input is passed as a parameter, never a mutable global.
- Verification command (end state): `sh tests/setup.test.sh && node --test 'tests/*.test.cjs'`.

## Review Focus

- A `### ` subheading inside `## Sync` must not end the section (only `## ` does). Test added in Task 1.
- An older install whose Drift SessionStart entry has a different matcher (e.g. `startup`) must not get a second Drift entry: detection stays "event + script", matcher only for the Guard's three entries. Test added in Task 6.
- The Drift hook's owner copy (`systemMessage`) must stay byte-identical: the new policy line must start with `Per global.md` so `zh()` drops it. Pinned by the `session()` helper's existing assertion (no `Per global.md` in `systemMessage`), kept in Tasks 3 and 5.
- Test files now run in parallel under `node --test`: no test may write anywhere but its own `mkdtemp` directory (`tests/setup.test.sh` stays outside `node --test`, since it writes `skills/zz-test-standin` into the kit). Checked by the full run in Tasks 5–7.
- The Guard without `lib/` still denies force pushes and pathless commits on the main checkout, and asks even under `Push: owner`. Tests added in Task 1.

---

### Task 1: `lib/project.cjs`, the one reader of Push and Pull policy

**Files:**
- Create: `lib/project.cjs`
- Modify: `hooks/guard.cjs` (the `pushPolicy` function and a require near the top)
- Modify: `hooks/drift.cjs` (delete `policies()` and its comment; require it from lib)
- Create: `tests/guard-policy.test.cjs`
- Modify: `tests/drift.test.cjs` (three new cases only)

**Interfaces:**
- Produces: `require('../lib/project.cjs').policies(top: string) -> { push: 'ask'|'owner'|'auto', pull: 'ff'|'rebase' }`, where `top` is a repo toplevel; reads `<top>/docs/agents/project.md`; never throws (any error, `top` undefined included, gives `{ push: 'ask', pull: 'ff' }`).

- [ ] **Step 1: Write `tests/guard-policy.test.cjs`**

Copy the scaffolding of `tests/guard.test.cjs` (the `T` mkdtemp with exit cleanup, `env` with the git identity and `CLAUDE_PROJECT_DIR` deleted, `sh`, `repo(name)`, `expect`), but with `hook(guardPath, input)` taking the Guard's path, and a writer for a whole `project.md`:

```js
const GUARD = path.join(__dirname, '..', 'hooks', 'guard.cjs');
const bash = (guard, cwd, command) => /* spawnSync('node', [guard], { input: JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd }), env, encoding: 'utf8' }); status 0; decision or 'none' */;
const md = (name, text) => { const dir = repo(name); fs.mkdirSync(path.join(dir, 'docs', 'agents'), { recursive: true }); fs.writeFileSync(path.join(dir, 'docs', 'agents', 'project.md'), text); return dir; };

// Only `## Sync` counts.
expect(bash(GUARD, md('above', '# Project\n\n## Notes\n\nPush: auto\n\n## Sync\n\nPull: ff\n'), 'git push'), 'ask', 'a Push: auto above `## Sync` does not count');
expect(bash(GUARD, md('later', '# Project\r\n\r\n## Sync\r\n\r\nPull: ff\r\n\r\n## Later\r\n\r\nPush: auto\r\n'), 'git push'), 'ask', 'a Push: auto in the section after `## Sync` does not count');
expect(bash(GUARD, md('nosync', '# Project\n\nPush: auto\n'), 'git push'), 'ask', 'no `## Sync`: ask');
expect(bash(GUARD, md('wins', '# Project\n\nPush: auto\n\n## Sync\n\nPush: owner\n'), 'git push'), 'deny', 'the value under `## Sync` wins over one above it');
expect(bash(GUARD, md('sub', '# Project\n\n## Sync\n\n### Notes\n\nPush: auto\n'), 'git push'), 'none', 'a `### ` heading does not end `## Sync`');
expect(bash(GUARD, md('crlf', '# Project\r\n\r\n## Sync\r\n\r\nPush: auto\r\n'), 'git push'), 'none', 'CRLF: the value under `## Sync` counts');

// Fail closed: a Guard that cannot load lib/project.cjs asks at every push and still denies what it denied.
const COPY = path.join(T, 'bare', 'hooks', 'guard.cjs'); // no T/bare/lib beside it
fs.mkdirSync(path.dirname(COPY), { recursive: true }); fs.copyFileSync(GUARD, COPY);
const auto = md('auto', '# Project\n\n## Sync\n\nPush: auto\n');
expect(bash(COPY, auto, 'git push'), 'ask', 'no reader: Push: auto still asks');
expect(bash(COPY, md('owner', '# Project\n\n## Sync\n\nPush: owner\n'), 'git push'), 'ask', 'no reader: Push: owner asks too');
expect(bash(COPY, auto, 'git push --force'), 'deny', 'no reader: a force push is still denied');
expect(bash(COPY, auto, 'git commit -m x'), 'deny', 'no reader: a pathless commit on the main checkout is still denied');
console.log('PASS');
```

- [ ] **Step 2: Add the Drift side of the same scoping to `tests/drift.test.cjs`**

Right after the `auto-behind` case (`expect(session(d), ['branch main: behind origin/main by 1'], 'ff', 'Push: auto, behind: fast-forwards');`), add, still in the old `RULES` vocabulary (Task 3 converts them):

```js
// Only `## Sync` counts: a `Push:` or `Pull:` elsewhere in project.md changes nothing.
function projectMd(dir, text) {
  fs.mkdirSync(path.join(dir, 'docs', 'agents'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', 'agents', 'project.md'), text);
  sh(dir, 'add', 'docs'); sh(dir, 'commit', '-q', '-m', 'project'); sh(dir, 'push', '-q');
  return dir;
}
d = projectMd(clone('policy-above'), '# Project\n\n## Notes\n\nPush: auto\nPull: rebase\n\n## Sync\n\nPush: owner\n'); commit(d, 'x.txt');
expect(session(d), ['branch main: ahead of origin/main by 1'], 'owner', 'a Push: above `## Sync` does not count');
d = projectMd(clone('policy-after'), '# Project\n\n## Sync\n\nPush: ask\n\n## Later\n\nPush: auto\nPull: rebase\n'); advance(d); commit(d, 'y.txt');
expect(session(d), ['branch main: behind'], 'ask', 'a Pull: rebase in the section after `## Sync` does not count');
d = projectMd(clone('policy-none'), '# Project\n\nPush: auto\nPull: rebase\n'); commit(d, 'x.txt');
expect(session(d), ['branch main: ahead of origin/main by 1'], 'push', 'no `## Sync`: the defaults');
```

- [ ] **Step 3: Run both; they fail**

Run: `node tests/guard-policy.test.cjs; node tests/drift.test.cjs`
Expected: guard-policy fails at `'a Push: auto above \`## Sync\` does not count'` (got none); drift fails at `'a Push: above \`## Sync\` does not count'`.

- [ ] **Step 4: Write `lib/project.cjs`**

Header comment: the one place in the kit that reads a repo's `docs/agents/project.md` values; the Guard and the Drift hook require it; anything unreadable or unknown is the default, and it never throws (the Guard fails closed only when it cannot load this file). Body:

```js
const ALLOWED = { push: ['ask', 'owner', 'auto'], pull: ['ff', 'rebase'] }; // the first is the default
function policies(top) {
  let sync = [];
  try {
    const lines = fs.readFileSync(path.join(top, 'docs', 'agents', 'project.md'), 'utf8').split(/\r?\n/);
    const start = lines.findIndex((l) => /^## Sync[ \t]*$/.test(l));
    if (start >= 0) {
      const rest = lines.slice(start + 1);
      const end = rest.findIndex((l) => l.startsWith('## '));
      sync = end < 0 ? rest : rest.slice(0, end);
    }
  } catch {}
  const read = (key, allowed) => {
    const v = sync.map((l) => new RegExp(`^${key}:[ \\t]*(\\S+)[ \\t]*$`).exec(l)?.[1]).find(Boolean);
    return allowed.includes(v) ? v : allowed[0];
  };
  return { push: read('Push', ALLOWED.push), pull: read('Pull', ALLOWED.pull) };
}
module.exports = { policies };
```

- [ ] **Step 5: Guard uses it and fails closed**

In `hooks/guard.cjs`, after the `child_process` require:

```js
// The one reader of project.md's Push policy. Fails closed: without it every push asks, whatever the policy.
let project = null;
try { project = require('../lib/project.cjs'); } catch {}
```

Replace `pushPolicy(cwd, globals)` (same signature, same comment intent): `if (!project) return 'ask';` then `try { return project.policies(git(cwd, globals, ['rev-parse', '--show-toplevel'])[0]).push; } catch { return 'ask'; }`. Add one sentence to the file's header comment: the shared reader is the exception to "let through": without it every push asks. Nothing else in the Guard changes.

- [ ] **Step 6: Drift hook uses it**

In `hooks/drift.cjs`, delete `policies(top)` and its two comment lines (`// The repo's Push policy and Pull policy, read as the Guard reads Push…` and the `ponytail:` line), and add `const { policies } = require('../lib/project.cjs');` next to the transcript require. Call sites (`report(s, policies(top))`, `policies(kit)`) stay.

- [ ] **Step 7: Run everything; it passes**

Run: `node tests/guard-policy.test.cjs && node tests/guard.test.cjs && node tests/drift.test.cjs && node tests/run-record.test.cjs`
Expected: four `PASS` lines; `tests/guard.test.cjs` is untouched (`git diff --quiet main -- tests/guard.test.cjs`).

- [ ] **Step 8: Commit**

```bash
git add lib/project.cjs tests/guard-policy.test.cjs
git commit lib/project.cjs hooks/guard.cjs hooks/drift.cjs tests/guard-policy.test.cjs tests/drift.test.cjs -F - <<'EOF'
[hook-modules] lib/project.cjs: one reader of Push and Pull policy, only under `## Sync`; the Guard fails closed without it
EOF
```

---

### Task 2: `lib/spec.cjs`, the one reader of a spec's header

**Files:**
- Create: `lib/spec.cjs`
- Modify: `bin/run-record.cjs` (`readSpec`)
- Modify: `hooks/drift.cjs` (`outcomeNote`'s `done()`)
- Modify: `skills/outcome-audit/SKILL.md` (line 23's pointer only)

**Interfaces:**
- Produces: `require('../lib/spec.cjs')` → `{ header(text: string) -> string, field(text: string, key: string) -> string | null }`. `header` is `text.split(/\r?\n\r?\n/)[0]`; `field` is the first header line `^<key>:[ \t]*(.*)$` (multiline), its value `.trim()`, or `null` when absent or empty.

The spec's new spec-header tests are already existing Drift assertions, which keep passing here and move verbatim in Task 5: `specs()` writes `Status: done\r\nMerge: auto\n\n…` (a CRLF header read as done), and `.scratch/open/spec.md` = `'Status: ready-for-agent\n\nStatus: done\n'` with the comment "`done` below the header does not count". No new test file.

- [ ] **Step 1: Write `lib/spec.cjs`**

Header comment: the one place in the kit that reads a spec's header, the lines before its first blank line, CRLF or LF; `hooks/drift.cjs` (the Outcome audit count) and `bin/run-record.cjs` require it; `skills/outcome-audit/SKILL.md` section 2 **Merge** reads the header the same way: change both together. Never throws on a string.

- [ ] **Step 2: run-record uses it**

`const specHeader = require('../lib/spec.cjs');` at the top; in `readSpec`, drop the local `header` and replace `field` with `const field = (k, dflt) => specHeader.field(text, k) ?? dflt;`. The returned object is unchanged.

- [ ] **Step 3: The Drift hook uses it**

Require it as `specHeader` in `hooks/drift.cjs`; in `outcomeNote`'s `done()`, replace the regex test with `specHeader.field(texts[i], 'Status') === 'done'`, and drop the trailing `// the header only; outcome-audit section 2 **Merge**…` comment (it now lives in `lib/spec.cjs`).

- [ ] **Step 4: Point the skill at it**

In `skills/outcome-audit/SKILL.md` line 23, change only "The Drift hook (`hooks/drift.cjs`, `outcomeNote`) reads the header the same way" to "`lib/spec.cjs`, which the Drift hook and `run-record` use, reads the header the same way"; the rest of the sentence stays.

- [ ] **Step 5: Run the tests; they pass**

Run: `node tests/drift.test.cjs && node tests/run-record.test.cjs && node tests/guard.test.cjs`
Expected: three `PASS` lines; `git diff --quiet main -- tests/run-record.test.cjs tests/guard.test.cjs`.

- [ ] **Step 6: Commit**

```bash
git add lib/spec.cjs
git commit lib/spec.cjs bin/run-record.cjs hooks/drift.cjs skills/outcome-audit/SKILL.md -F - <<'EOF'
[hook-modules] lib/spec.cjs: one reader of a spec's header, for the Drift hook's Outcome audit count and run-record
EOF
```

---

### Task 3: The Drift report states facts and policies and points to `global.md`

**Files:**
- Modify: `hooks/drift.cjs` (delete `ASK`, `FF`, `PUSH`, `REJECTED`, `REBASE` and their comment; rewrite `report()`; the two Unknown fallbacks; header comment line 14)
- Modify: `tests/drift.test.cjs` (`RULES`/`expect` and the policy argument of each `expect` call)

**Interfaces:**
- Produces (exact copy, relied on by Tasks 4 and 5):
  - `POINTER = 'Per global.md, act on this as its Drift rules say'`
  - a block where a rule applies ends with `${POINTER}; this repo's Push policy is ${push} and its Pull policy is ${pull}.`
  - the two Unknown fallbacks are `Drift check: Unknown, it did not finish within 25s.\n${POINTER}.` and `Drift check: Unknown, the check itself failed (<message>).\n${POINTER}.`
  - `report(s, p) -> { lines: string[], rules: string[] }` (unchanged shape)

Decided: the policy line prints exactly where a rule copy printed before: when the repo is Unknown or a reported branch is behind or ahead. A block of facts no rule acts on (only uncommitted changes, no upstream, no remote, an old `workflow.md`, an audit reminder) gets none, as before.

- [ ] **Step 1: Replace `RULES` and `expect` in `tests/drift.test.cjs`**

```js
// A block where a Drift rule applies ends with this line, naming the repo's policies; global.md holds the rules themselves.
const POINTER = "Per global.md, act on this as its Drift rules say; this repo's Push policy is ";
function expect(text, has, policy, what) { // policy: '<push> <pull>' when a Drift rule applies, else false
  assert.ok(text, `${what}: no output`);
  for (const h of has) assert.ok(text.includes(h), `${what}: missing "${h}" in:\n${text}`);
  if (!policy) return assert.ok(!text.includes('Per global.md'), `${what}: no Drift rule applies, yet:\n${text}`);
  const [push, pull] = policy.split(' ');
  assert.ok(text.includes(`${POINTER}${push} and its Pull policy is ${pull}.`), `${what}: Push policy ${push} and Pull policy ${pull} not named:\n${text}`);
}
```

- [ ] **Step 2: Convert each `expect` call's third argument**

Every `false` stays `false`. Every truthy value becomes `'ask ff'`, except these (by `what` label):
- `'Pull: rebase, main diverged: rebases, does not ask'` → `'ask rebase'`, and drop `'Rebase rule'` from its `has`.
- `'Pull: rebase, main diverged, dirty: …'` → `'ask rebase'`, `has` becomes `['uncommitted changes']`.
- `'Pull: rebase, ahead: a rejected push rebases'` → `'ask rebase'`, drop ``'A rejected push of `main`: the Rebase rule'`` from `has`.
- `'Pull: rebase, another branch diverged: asks'` → `'ask rebase'`.
- `'Push: auto, ahead: pushes without offering'` → `'auto ff'`, drop `'A rejected push: stop'` from `has`.
- `'Push: owner, ahead: hands the command over'` → `'owner rebase'`; delete the following `assert.ok(!ownerText.includes('rejected'), …)`.
- `'Push: auto, behind: fast-forwards'` → `'auto ff'`.
- Task 1's three cases: `'owner'` → `'owner ff'`, `'ask'` → `'ask ff'`, `'push'` → `'ask ff'`.

No other line of the file changes.

- [ ] **Step 3: Run it; it fails**

Run: `node tests/drift.test.cjs`
Expected: FAIL at `'behind, clean: Push policy ask and Pull policy ff not named'`.

- [ ] **Step 4: Rewrite the report in `hooks/drift.cjs`**

Delete the rule constants and the comment above them (`// Copies of the Drift rules in global.md…`). Add `POINTER` (exact copy above). `report(s, p)` keeps its line-building loop but replaces the four flags with one `rule` flag, true when `s.unknown` or a pushed branch line has `b.behind || b.ahead`, and returns `rules: rule ? [\`${POINTER}; this repo's Push policy is ${p.push} and its Pull policy is ${p.pull}.\`] : []`. Rewrite its comment to say that. The two fallbacks at the bottom replace `${ASK}` with `${POINTER}.`. Replace header line 14 with: "The agent's text states the facts and the repo's Push policy and Pull policy, and points to global.md's Drift rules, which it never restates." `zh()` is untouched: the new line starts with `Per global.md`, so the owner's copy drops it.

- [ ] **Step 5: Run the tests; they pass**

Run: `node tests/drift.test.cjs && node tests/guard.test.cjs && node tests/guard-policy.test.cjs`
Expected: three `PASS` lines.

- [ ] **Step 6: Commit**

```bash
git commit hooks/drift.cjs tests/drift.test.cjs -F - <<'EOF'
[hook-modules] Drift report: facts, the repo's Push and Pull policy and a pointer to global.md's Drift rules, no copy of them
EOF
```

---

### Task 4: Split the Drift hook into five modules behind a dispatcher

**Files:**
- Create: `hooks/drift-check.cjs`, `hooks/audit-due.cjs`, `hooks/session-title.cjs`, `hooks/context-size.cjs`, `hooks/language-check.cjs`
- Modify: `hooks/drift.cjs` (becomes the dispatcher)
- Modify: `lib/transcript.cjs` line 2 comment, `lib/spec.cjs` and `lib/project.cjs` header comments (who requires them), `skills/rule-audit/SKILL.md` line 11, `skills/outcome-audit/SKILL.md` line 13 (pointers only)

`tests/drift.test.cjs` is not edited in this task: it runs through `hooks/drift.cjs` and must pass unchanged, which proves the split changed no behaviour.

**Interfaces** (every function below is moved verbatim from today's `hooks/drift.cjs` unless marked new; each comment moves with its code):
- `hooks/drift-check.cjs` exports `{ ENV, git, session, unknown, zh, cli, SESSION_DEADLINE }`.
  - Holds: `FETCH_TIMEOUT`, `SESSION_DEADLINE` (comment now says "under the 30 s timeout hooks/hook-list.json registers"; Task 6 creates that file), `ROOTS`, `KIT`, `ENV` (with its `ponytail:` comment), `POINTER`, `git`, `inspect`, `branchDrift`, `report`, `block`, `kitDir`, `template`, the drift `ZH` pairs (every pair except the five audit ones), `find`, `pool`, `USAGE`, `scan`, `cli`; requires `../lib/project.cjs`.
  - `session(hook: object, notes: (top, kit, self) => Promise<string[]>) -> Promise<string|null>`: today's `session()` with `input` taken from `hook` (no stdin read) and the audit calls replaced by one `notes(top, real, self)` inside the same `Promise.all`; its lines are pushed after the template line, in the order returned.
  - `unknown(reason: string) -> string` (new): `` `Drift check: Unknown, ${reason}.\n${POINTER}.` ``.
  - `zh(text: string, more: Array<[RegExp, string]> = []) -> string`: today's `zh` applying `[...ZH, ...more]`.
- `hooks/audit-due.cjs` exports `{ notes, ZH }`.
  - Holds: `KIT_CARRIED`, `inRuleLayer`, `blobs`, `auditNote`, `outcomeNote`, the five audit `ZH` pairs in their current order; requires `./drift-check.cjs` for `{ git, ENV }` and `../lib/spec.cjs`.
  - `notes(top, kit, self) -> Promise<string[]>` (new): runs `auditNote(top, kit, self)` and `outcomeNote(top)` in parallel, each through today's `quiet` 10 s wrapper (moved here with its comment), returns the non-null ones, Rule audit first.
- `hooks/session-title.cjs` exports `{ head, PROMPT }`: holds `DEVICE`, `device`, `LOAD`, `TITLE`, `CLEARED`, `PROMPT`; `head(source) -> string` (new) is `` `${device()}\n${source === 'clear' ? CLEARED : TITLE}` ``.
- `hooks/context-size.cjs` exports `{ compactNote }`: holds `COMPACT_AT`, `COMPACT_STEP` (with the /drain comment), `COMPACT_STATE`, `contextSize`, `compactNote(hook)`; requires `../lib/transcript.cjs`.
- `hooks/language-check.cjs` exports `{ stopNote }`: holds `english`, `fedBack`, `turnTexts`, `stopNote(hook)`; requires `../lib/transcript.cjs`.
- No module reads stdin or runs anything at load; `let input` disappears.

- [ ] **Step 1: Create the five modules** as listed, each with a two-line header comment saying what it is and that loading it runs nothing. The Drift check header carries today's lines on fetch-only writes and Unknown-never-"no Drift"; the Audit due header today's "(not Drift: never Unknown, silent when it cannot tell)".

- [ ] **Step 2: Reduce `hooks/drift.cjs` to the dispatcher**

Header comment: the entry for the hook commands and the `drift` command; it only dispatches; one line per argument naming the module(s) it calls (as in today's header, minus the behaviour detail now in the modules). Body:

```js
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
```

- [ ] **Step 3: Update the pointers**

`lib/transcript.cjs` line 2: "hooks/context-size.cjs, hooks/language-check.cjs and bin/run-record.cjs require it; …". `lib/project.cjs`: the Guard and `hooks/drift-check.cjs`. `lib/spec.cjs`: `hooks/audit-due.cjs` and `bin/run-record.cjs`. `skills/rule-audit/SKILL.md` line 11: `hooks/drift.cjs` → `hooks/audit-due.cjs`. `skills/outcome-audit/SKILL.md` line 13: `hooks/drift.cjs` → `hooks/audit-due.cjs`. Then `git grep -n "hooks/drift.cjs" -- skills templates lib` must show no line naming it as the home of a moved function (`inRuleLayer`, `outcomeNote`, the transcript readers).

- [ ] **Step 4: Check that loading runs nothing**

Run: `for m in drift-check audit-due session-title context-size language-check; do node -e "require('./hooks/$m.cjs')" </dev/null | wc -c; done`
Expected: `0` five times, each returning at once.

- [ ] **Step 5: Run the tests unchanged; they pass**

Run: `git diff --quiet HEAD -- tests && echo tests-untouched`, then `node tests/drift.test.cjs && node tests/guard.test.cjs && node tests/guard-policy.test.cjs && node tests/run-record.test.cjs && node tests/transcripts.test.cjs && sh tests/setup.test.sh`
Expected: six `PASS` lines.

- [ ] **Step 6: Commit**

```bash
git add hooks/drift-check.cjs hooks/audit-due.cjs hooks/session-title.cjs hooks/context-size.cjs hooks/language-check.cjs
git commit hooks lib skills/rule-audit/SKILL.md skills/outcome-audit/SKILL.md -F - <<'EOF'
[hook-modules] Drift hook: hooks/drift.cjs only dispatches, to Drift check, Audit due, Session title, Context size and Language check modules
EOF
```

---

### Task 5: One test file per Drift hook module, run by `node --test`

**Files:**
- Create: `tests/helpers.cjs`, `tests/drift-check.test.cjs`, `tests/audit-due.test.cjs`, `tests/session-title.test.cjs`, `tests/context-size.test.cjs`, `tests/language-check.test.cjs`
- Delete: `tests/drift.test.cjs`
- Modify: `docs/agents/project.md` (Verification command)

**Interfaces:**
- Produces `tests/helpers.cjs` (not matched by `tests/*.test.cjs`): `module.exports = { sandbox, expect }`.
  - `sandbox(prefix: string) -> box`: makes its own `T` (`mkdtemp` under `os.tmpdir()` named `<prefix>-`, removed on exit), `HOME = T/home` with `.claude/`, `env` exactly as today (git identity, `CLAUDE_PROJECT_DIR` deleted, `HOME` and `USERPROFILE`), and returns `box = { T, HOME, env, DRIFT, sh, commit, clone, advance, session }`, those functions moved verbatim with their own `n` counter. `box.session(cwd, source)` is today's `session()` storing into `box.lastDevice`, `box.lastTitle`, `box.lastOwner`.
  - `expect(text, has, policy, what)`: Task 3's, with `POINTER`.

Each test file starts `const { sandbox, expect } = require('./helpers.cjs'); const box = sandbox('<module>'); const { T, HOME, env, DRIFT, sh, commit, clone, advance, session } = box;` (only what it uses), requires what its code needs (`assert`, `fs`, `path`, `child_process`), and ends with `console.log('PASS');`. The only edits to moved lines: `lastDevice`/`lastTitle`/`lastOwner` become `box.lastDevice`/`box.lastTitle`/`box.lastOwner`.

- [ ] **Step 1: Write `tests/helpers.cjs`**

- [ ] **Step 2: Move the assertions** from `tests/drift.test.cjs`, by anchor:
  - `tests/session-title.test.cjs`: from `// SessionStart.` through the `--prompt` block (`'--prompt: no reply-language reminder'`), then `assert.strictEqual(lastDevice, 'Device: mbp', 'device file read and trimmed');`.
  - `tests/context-size.test.cjs`: the `{ // Compact proposal: … }` block.
  - `tests/language-check.test.cjs`: the `// --stop: …` comment and its block.
  - `tests/drift-check.test.cjs`: from `let d = clone('behind'); advance(d);` through `expect(session(stranger), …)` (the Sync cases and Task 1's `projectMd` cases included), then from `// The drift command.` to the end.
  - `tests/audit-due.test.cjs`: setup `const kit = clone('kit-real'); fs.mkdirSync(path.join(kit, 'templates')); fs.symlinkSync(kit, path.join(HOME, '.claude', 'kit'), 'junction');` (audit lines read the kit's `templates/`), then from `// The Rule audit reminder…` through `assert.strictEqual(session(oNotDue), null, …)`.

  Then `git rm tests/drift.test.cjs`. Every `assert`/`expect` line of the deleted file must land in exactly one new file: `git show HEAD:tests/drift.test.cjs | grep -cE '^\s*(assert|expect)\('` must equal the same count summed over `tests/helpers.cjs` and the five new test files.

- [ ] **Step 3: Run each file alone, then all**

Run: `for f in tests/*.test.cjs; do node "$f" || echo "FAIL $f"; done`, then `node --test 'tests/*.test.cjs'`
Expected: every file prints `PASS`; `node --test` reports ten `ok` lines (`audit-due`, `channel`, `context-size`, `drift-check`, `guard`, `guard-policy`, `language-check`, `run-record`, `session-title`, `transcripts`) and `# fail 0`. `node --test tests/` is not used: Node 22 treats the directory as a file.

- [ ] **Step 4: Update the Verification command** in `docs/agents/project.md` to:

`` `sh tests/setup.test.sh && node --test 'tests/*.test.cjs'` — then, for a change to a skill or a template, run the skill by hand in a throwaway repo under the session's scratchpad and keep its output as evidence. ``

(Only the backticked command changes; the sentence after it stays as it is.)

- [ ] **Step 5: Run the Verification command**

Run: `sh tests/setup.test.sh && node --test 'tests/*.test.cjs'`
Expected: `PASS`, then `# fail 0`.

- [ ] **Step 6: Commit**

```bash
git add tests/helpers.cjs tests/drift-check.test.cjs tests/audit-due.test.cjs tests/session-title.test.cjs tests/context-size.test.cjs tests/language-check.test.cjs
git commit tests docs/agents/project.md -F - <<'EOF'
[hook-modules] tests: one file per Drift hook module, no shared state, all run by node --test
EOF
```

---

### Task 6: The hook list, written once

**Files:**
- Create: `hooks/hook-list.json`
- Modify: `setup.sh` section 4 (lines 92–147 today)
- Modify: `tests/setup.test.sh`
- Modify: `README.md` (the `hooks/guard.cjs`, `hooks/drift.cjs` and `lib/transcript.cjs` bullets)

**Interfaces:**
- Produces `hooks/hook-list.json`, an array; entry fields: `event`, `matcher` (optional), `command`, `timeout` (optional, seconds), `name` (what `setup.sh` prints as "installed the <name> in …" and "lacks the <name>"). Exact content:

```json
[
  { "event": "PreToolUse", "matcher": "Skill", "command": "node \"$HOME/.claude/kit/hooks/guard.cjs\"", "name": "Guard hook for Skill" },
  { "event": "PreToolUse", "matcher": "Bash", "command": "node \"$HOME/.claude/kit/hooks/guard.cjs\"", "name": "Guard hook for Bash" },
  { "event": "PreToolUse", "matcher": "Edit|Write|NotebookEdit", "command": "node \"$HOME/.claude/kit/hooks/guard.cjs\"", "name": "Guard hook for Edit|Write|NotebookEdit" },
  { "event": "SessionStart", "matcher": "startup|resume|clear", "command": "node \"$HOME/.claude/kit/hooks/drift.cjs\" --session", "timeout": 30, "name": "Drift check hook" },
  { "event": "UserPromptSubmit", "command": "node \"$HOME/.claude/kit/hooks/drift.cjs\" --prompt", "name": "Session title reminder hook" },
  { "event": "PostToolUse", "matcher": "Bash", "command": "node \"$HOME/.claude/kit/hooks/drift.cjs\" --tool", "name": "Context size hook" },
  { "event": "Stop", "command": "node \"$HOME/.claude/kit/hooks/drift.cjs\" --stop", "name": "Language check hook" }
]
```

Decided: detection stays as today. An entry counts as installed when its event has a settings entry whose JSON contains its script path (`kit/hooks/<file>`, the match of `/kit\/hooks\/[\w.-]+/` in `command`), plus the same `matcher` only when the list holds that event and script more than once (the Guard's three). Installing pushes `{ matcher?, hooks: [{ type: "command", command, timeout? }] }`, the shape installed today. Owner-visible change: a missing Guard matcher prints one line each ("installed the Guard hook for Bash in …") instead of one line listing them.

- [ ] **Step 1: Make `tests/setup.test.sh` read the list**

After the skills-link checks, add the helpers:

```sh
LIST="$KIT/hooks/hook-list.json"
N=$("$NODE" -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).length)' "$LIST")
hookname() { "$NODE" -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))[process.argv[2]].name)' "$LIST" "$1"; }
# hook <i> count|drop: settings.json entries equal to list entry <i> as setup.sh installs it: count them, or remove them.
hook() { "$NODE" -e '
const fs = require("fs"); const [list, file, i, op] = process.argv.slice(1);
const h = JSON.parse(fs.readFileSync(list, "utf8"))[i]; const s = JSON.parse(fs.readFileSync(file, "utf8"));
const want = JSON.stringify({ ...(h.matcher && { matcher: h.matcher }), hooks: [{ type: "command", command: h.command, ...(h.timeout && { timeout: h.timeout }) }] });
const mine = (e) => JSON.stringify(e) === want;
if (op === "count") console.log((s.hooks?.[h.event] ?? []).filter(mine).length);
else { s.hooks[h.event] = s.hooks[h.event].filter((e) => !mine(e)); fs.writeFileSync(file, JSON.stringify(s)); }' "$LIST" "$T/.claude/settings.json" "$1" "$2"; }
once() { i=0; while [ "$i" -lt "$N" ]; do [ "$(hook "$i" count)" = 1 ] || fail "$1: the $(hookname "$i") is not installed exactly once"; i=$((i + 1)); done; }
once "two runs"
```

Replace the hard-coded per-hook checks after the two runs (`grep -c 'kit/hooks/guard.cjs' … = 3`, the Edit matcher grep, the four `drift.cjs.* --<arg>"` counts and the `startup|resume|clear` grep) with that `once "two runs"`; keep the `keep-me`, `echo mine`, `echo my-start` and language checks. In the "full Guard but no language" block keep its two first checks and replace the `grep -c … = 3` with `once "a language re-run"`. Replace the five "A device without X gains just X" blocks (Drift check, Session title reminder, Context size, Language check, and "An older install (Skill and Bash only)") with:

```sh
# An empty settings.json gains every hook in the list, once.
cp "$T/.claude/settings.json" "$T/kept-settings"; echo '{}' > "$T/.claude/settings.json"
HOME="$T" sh "$KIT/setup.sh" >/dev/null; HOME="$T" sh "$KIT/setup.sh" >/dev/null
once "an empty settings.json"
cp "$T/kept-settings" "$T/.claude/settings.json"

# Each hook in the list, gone from a device: --check names it as the list does, and setup.sh re-adds just that one.
i=0
while [ "$i" -lt "$N" ]; do
  h=$(hookname "$i"); hook "$i" drop
  rc=0; out=$(HOME="$T" sh "$KIT/setup.sh" --check) || rc=$?
  [ "$rc" = 1 ] || fail "--check exit $rc without the $h, want 1"
  case "$out" in *"lacks the $h") ;; *) fail "--check did not name the missing $h: $out" ;; esac
  out=$(HOME="$T" sh "$KIT/setup.sh")
  case "$out" in "installed the $h in "*) ;; *) fail "re-adding the $h printed: $out" ;; esac
  [ "$(echo "$out" | wc -l | tr -d ' ')" = 1 ] || fail "re-adding the $h installed more: $out"
  once "after re-adding the $h"
  i=$((i + 1))
done

# An older install whose Drift check entry has another matcher is not given a second one.
"$NODE" -e '
const fs = require("fs"); const f = process.argv[1]; const s = JSON.parse(fs.readFileSync(f, "utf8"));
for (const e of s.hooks.SessionStart) if (JSON.stringify(e).includes("drift.cjs")) e.matcher = "startup";
fs.writeFileSync(f, JSON.stringify(s));' "$T/.claude/settings.json"
HOME="$T" sh "$KIT/setup.sh" | grep -q 'Drift check hook' && fail "a Drift check entry with another matcher was installed again"
[ "$(grep -c 'drift.cjs.* --session"' "$T/.claude/settings.json")" = 1 ] || fail "Drift check entry duplicated"
```

The owner-set-language block, the section 4 `--check` block (the `lacks the Guard hook for Bash; the Drift check hook; …; language$` expectation) and everything else stay as they are.

- [ ] **Step 2: Run it; it fails**

Run: `sh tests/setup.test.sh`
Expected: FAIL (`hooks/hook-list.json` missing, so `N` is empty and node errors).

- [ ] **Step 3: Create `hooks/hook-list.json`** with the exact content above.

- [ ] **Step 4: Rewrite `setup.sh` section 4**

Section comment: "4. The kit's hooks, each one entry of hooks/hook-list.json (the only place they are listed), and language, which puts global.md's reply-language rule into the system prompt, where it outlasts a long session. --check writes nothing and reports what is missing." Delete `GUARD_CMD`, `DRIFT_CMD`, `PROMPT_CMD`, `TOOL_CMD`, `STOP_CMD`. The node script takes `"$SETTINGS" "$KIT/hooks/hook-list.json" "$CHECK"`, keeps the STOP on invalid JSON, the language copy and its comment, the exit codes and the `|| if [ -n "$CHECK" ] …` tail, and replaces the five `need*` pairs with the list:

```js
const list = JSON.parse(fs.readFileSync(listFile, "utf8"));
s.hooks ??= {};
// Installed: an entry of its event runs its script; when the list has that event and script more than once (the Guard), with its matcher too.
const script = (h) => /kit\/hooks\/[\w.-]+/.exec(h.command)[0];
const twins = (h) => list.filter((o) => o.event === h.event && script(o) === script(h)).length > 1;
const missing = list.filter((h) => !(s.hooks[h.event] ?? []).some((e) => JSON.stringify(e).includes(script(h)) && (!twins(h) || e.matcher === h.matcher)));
```

`--check` prints `` `TODO: run sh ~/.claude/kit/setup.sh; ${file} lacks ${[...missing.map((h) => `the ${h.name}`), needLang && "language"].filter(Boolean).join("; ")}` ``; install pushes each missing entry in the shape stated above, then prints `installed the ${h.name} in ${file}` per entry, then `set language in ${file}`. The no-node `todo` becomes: "install Node.js, then re-run setup.sh: without it the Guard and the other hooks in hooks/hook-list.json are not installed and language is not set".

- [ ] **Step 5: Run it; it passes**

Run: `sh tests/setup.test.sh`
Expected: `PASS`.

- [ ] **Step 6: Point the README at the list**

Replace the `hooks/guard.cjs` and `hooks/drift.cjs` bullets with:

```markdown
- `hooks/hook-list.json` — every hook `setup.sh` installs in `~/.claude/settings.json`, one entry each: its event, matcher, command and timeout, and the name `setup.sh` reports. The only place the hooks are listed.
- `hooks/guard.cjs` — the Guard: it backs the push, commit and brainstorming rules, keeps sessions outside the kit from editing it, and keeps sessions outside the Knowledge base to its inbox.
- `hooks/drift.cjs` — the Drift hook. It only dispatches, to one module per feature beside it: `drift-check.cjs` (Drift or Unknown in the session's repo and in the kit, and whether the repo's `workflow.md` is older than the kit's template), `audit-due.cjs` (the Rule audit and Outcome audit reminders), `session-title.cjs`, `context-size.cjs` (the Compact proposal reminder) and `language-check.cjs`. Run with no arguments it is the `drift` command (`bin/`, put on PATH by hand): it fetches and reports every repo under the roots listed in `~/.claude/drift-roots`, except Retired repos: a `!<path>` line there retires that directory and every repo under it, which `drift` only counts. It also lists each repo whose `workflow.md` is older than the kit's template, counted apart from Drift, so you can see where `/sync-workflow` is due. Run `drift` before leaving a device.
```

and the `lib/transcript.cjs` bullet with:

```markdown
- `lib/` — code the hooks and commands share, one topic per file: `transcript.cjs`, the only code that knows where Claude Code keeps transcripts and what a record looks like (the Drift hook, `bin/run-record` and `bin/transcripts` read them through it); `project.cjs`, the only reader of a repo's Push policy and Pull policy (the Guard and the Drift hook); `spec.cjs`, the only reader of a spec's header (the Drift hook and `bin/run-record`).
```

- [ ] **Step 7: Run the Verification command**

Run: `sh tests/setup.test.sh && node --test 'tests/*.test.cjs'`
Expected: `PASS`, then `# fail 0`.

- [ ] **Step 8: Commit**

```bash
git add hooks/hook-list.json
git commit hooks/hook-list.json setup.sh tests/setup.test.sh README.md -F - <<'EOF'
[hook-modules] hooks/hook-list.json: the hook list written once; setup.sh, --check, the setup test and the README read it
EOF
```

---

### Task 7: Final verification and `Status: done`

**Files:**
- Modify: `.scratch/hook-modules/spec.md` (line 1)

- [ ] **Step 1: Run the Verification command once more on the whole branch**

Run: `sh tests/setup.test.sh && node --test 'tests/*.test.cjs'` and `git diff --quiet main -- tests/guard.test.cjs tests/run-record.test.cjs bin/drift bin/drift.cmd && echo unchanged`
Expected: `PASS`, `# fail 0`, `unchanged`.

- [ ] **Step 2: Check the installed commands still match**

Run: `node -e 'for (const h of require("./hooks/hook-list.json")) console.log(h.event, h.matcher ?? "-", h.command)'`
Expected: the seven commands of today's `setup.sh` (`guard.cjs` three times; `drift.cjs` with `--session`, `--prompt`, `--tool`, `--stop`), unchanged.

- [ ] **Step 3: Set the spec done** — line 1 of `.scratch/hook-modules/spec.md` becomes `Status: done`.

- [ ] **Step 4: Commit**

```bash
git commit .scratch/hook-modules/spec.md -F - <<'EOF'
[hook-modules] spec: Status: done

Fixes #44
Fixes #45
EOF
```
