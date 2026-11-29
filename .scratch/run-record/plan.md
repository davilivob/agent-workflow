# run-record Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A `run-record` command measures a session's time, tokens, models and efforts from its own transcript and writes a Run record under `docs/runs/`; `workflow.md`, `drain` and `specs-review` use it, and Batch runs report progress at every step.

**Architecture:** One dependency-free Node script, `bin/run-record.cjs`, with `bin/run-record` / `bin/run-record.cmd` wrappers like `bin/drift`. It finds the transcript by session id (`CLAUDE_CODE_SESSION_ID`), never by modification time, reads the main `.jsonl` plus `<session>/subagents/agent-*.jsonl` and `.meta.json`, and renders one Markdown file. The skills and `workflow.md` call it and commit the file it names on `main`. Black-box tests on hand-made fixtures, as `tests/drift.test.cjs` does.

**Tech Stack:** Node (built-ins only: `fs`, `os`, `path`, `child_process`), POSIX sh, cmd. Markdown docs.

**Spec:** `.scratch/run-record/spec.md`

Work happens in the worktree `.claude/worktrees/run-record` on branch `run-record`. Every path below is relative to that worktree.

## Global Constraints

- No dependencies; must run on macOS, Linux and Windows (Git Bash, PowerShell, cmd). Paths built with `path.join`; worktree paths in commands matched with `[\\/]`.
- Never locate the transcript by "newest file": session id only (`--session <id>` or env `CLAUDE_CODE_SESSION_ID`, which Claude Code sets in every Bash call).
- Numbers come from the transcript only; a field that cannot be measured prints `—` (U+2014). A missing or renamed transcript field never crashes the script.
- No cost in money anywhere.
- Context size = `input_tokens + cache_read_input_tokens + cache_creation_input_tokens`, the same formula as `contextSize()` in `hooks/drift.cjs` (do not `require` that file: it runs its CLI on load; copy the one line with a "change both together" comment).
- Assistant records repeat per content block with the same `message.id` and identical `usage`: count each `message.id` once.
- Subagent `agentType`, `description`, `parentAgentId` come from `.meta.json`; its model (`message.model`), effort (record-level `effort`), tokens and times come from its own `.jsonl`. `.meta.json` has no effort.
- Compaction = a main-transcript record `{"type":"system","subtype":"compact_boundary"}`.
- File name: `docs/runs/<YYYY-MM-DD-HHMM>-<device>-<slug | batch>.md`, the stamp in UTC from the record's start; device from `~/.claude/device` (trimmed), `unknown` in the name and `—` in the field when missing. An existing file is never overwritten (records are never edited).
- Commit prefixes: `[batch-run] run record: ...`, `[<slug>] run record: plan|execute|direct`; all land on `main` per `workflow.md` **Commits**.
- Push field: a Batch run's record is committed *before* its push and never edited, so its `Push:` line states what the run chose and will push (or why not), not the push's outcome; the outcome stays in the final message.
- Docs text below is exact copy unless marked otherwise; keep the existing wording around it.
- Verification: `sh tests/setup.test.sh && node tests/guard.test.cjs && node tests/drift.test.cjs && node tests/run-record.test.cjs`.

## Review Focus

- A transcript line that is not JSON, or an assistant record without `usage`: skipped, never a crash (fixture has a `not json` line; Task 1).
- Another session in the same project directory, written later than ours: never read (fixture `sess-2`, newer mtime; Task 1).
- Nested SDD subagents (spawnDepth 2) inside a Batch run's `<slug> execute` subagent: counted under that spec via `parentAgentId`, not dropped into "Other" (Task 2).
- A slug that is a prefix of another (`alpha` vs `alpha-2`): a command on `worktrees/alpha-2` is not alpha's verify or merge (Task 2 assertion).
- Running the same command twice within the same minute: the second exits 1 and leaves the first file byte-identical (Task 1).

---

## File Structure

- Create `bin/run-record.cjs` — the whole command: argument parsing, transcript lookup, measuring, attribution, rendering, writing.
- Create `bin/run-record` (sh) and `bin/run-record.cmd` — wrappers, as `bin/drift` / `bin/drift.cmd`.
- Create `tests/run-record.test.cjs` — fixture builder and black-box assertions.
- Modify `docs/agents/project.md:9` — add the new test to the Verification command.
- Modify `templates/workflow.md` — Direct paragraph (line 37), step 3 (after line 60), step 4 (after line 71), **Commits** prefix bullet (line 143).
- Modify `skills/drain/SKILL.md` — section 1 grouping (line 21), section 3 progress and subagent descriptions, section 4 Run record and final message.
- Modify `skills/specs-review/SKILL.md` — section 5 sources (lines 72, 75).
- Modify `.scratch/run-record/spec.md` only if a fact correction arises while executing.

## The command's interface (shared by all tasks)

```
run-record --route <batch|plan|execute|direct> --slug <slug> [--slug <slug> ...]
           [--session <id>] [--since <ISO timestamp>]
           [--result <text> | --result <slug>=<text> ...]
           [--group <slug>=<together|alone> ...] [--fixed <slug> ...]
           [--push <text>] [--out <file>]
run-record --prompts [--session <id>]
```

- `plan`, `execute`, `direct` take exactly one `--slug`; `batch` takes one or more. `--result` is plain text for the single-slug routes and `<slug>=<text>` (split at the first `=`) for `batch`.
- Repo = `git rev-parse --show-toplevel` of the cwd, falling back to the cwd. Spec read from `<repo>/.scratch/<slug>/spec.md`; output written to `<repo>/docs/runs/<name>.md` (directory created) unless `--out`.
- stdout: the written file's path, one line. Exit 0 written; 1 the file already exists (nothing written); 2 usage error, no session id, session id not matching `/^[\w-]+$/`, or no transcript found (stderr says which, starting `run-record: `).
- `--prompts`: one line per owner message in the main transcript: `<raw timestamp>\t<text, whitespace collapsed, first 80 chars>`. Owner message = `type:"user"`, not `isSidechain`, not `isMeta`, content a string or an array with a `text` block, text not starting with `<` (`// shortcut: an owner message starting with "<" is hidden; match on something else if that bites`).
- Lookup: first `<home>/.claude/projects/*/<id>.jsonl` (`os.homedir()`); subagents in `<that dir>/<id>/subagents/`.
- `--since`: main records with `Date.parse(timestamp) >= since`; a subagent is in range when its first record's timestamp is `>= since`. No `--since`: everything.

### Record format (exact)

```
# Run record: <slug, or batch>

- Route: <Batch run | Plan | Execute | Direct>
- Session: <id>
- Device: <code | —>
- Start: <YYYY-MM-DDTHH:MM:SSZ>
- End: <YYYY-MM-DDTHH:MM:SSZ>
- Wall: <wall>
- Model: <distinct main-thread message.model values, ", "-joined | —>
- Effort: <distinct main-thread effort values | —>
- Context size: <first> → <last>
- Compactions: <n>
- Side by side: <n | —>
- Push: <--push text | —>
- Tokens: input <n>, output <n>, cache read <n>, cache write <n>, thinking <n | —>

## <slug>

- Spec: <KB, one decimal> KB | —
- Plan: <v> · Execute: <v> · Merge: <v>
- Group: <Together | Alone | —>
- Result: <text | —>
- Spec fact corrected: <yes | no>
- Tokens: <sum over this section's rows of input + output + cache read + cache write>

| Step | By | Model | Effort | Agent type | Wall | Input | Output | Cache read | Cache write | Thinking |
| --- | --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| ... |
```

- Start/End: first/last main record timestamp in range (any type), ISO without milliseconds. Wall `formatWall(ms)`: `—` for null; under an hour `<m>m <s>s` (e.g. `0m 30s`, `35m 0s`); otherwise `<h>h <m>m`.
- Run-level `Tokens:` = the session's own main thread (in a Batch run, the conductor). Thinking = sum of `usage.output_tokens_details.thinking_tokens`, `—` when no message has it; any token column is `—` when no message in that row has a `usage`.
- `Plan/Execute/Merge`: header lines `^Plan:`, `^Execute:`, `^Merge:` of the spec, defaults `yes`, `sdd`, `auto` when the spec exists but lacks the line; all three `—` when there is no spec. `Spec:` = bytes / 1024, `toFixed(1)`.
- `Group:` from `--group` (`together` → `Together`, `alone` → `Alone`), else `—`. `Spec fact corrected:` `yes` when the slug is in `--fixed`, else `no`. `Side by side:` only for `batch`, else `—`.
- Rows, single-slug routes: first `| <plan|execute|direct> | session | <main model> | <main effort> | — | <range wall> | <main tokens> |`, then one row per in-range subagent, step the same, `By` = `subagent: <description>` (`subagent: —` without meta), Model/Effort distinct values from its `.jsonl`, Agent type from meta, Wall first→last record of its `.jsonl`. `execute` adds the verify and merge rows (Task 2) with `By` = `session`.
- Rows, `batch` (Task 2): subagents attributed by description; then verify and merge rows with `By` = `conductor`; unattributed subagents go in a final `## Other subagents` section holding only the table, step `—`.

---

### Task 1: The command for single-slug routes, its wrappers and its test

**Files:**
- Create: `bin/run-record.cjs`, `bin/run-record`, `bin/run-record.cmd`
- Create: `tests/run-record.test.cjs`
- Modify: `docs/agents/project.md:9`

**Interfaces:**
- Produces: the CLI above for `plan`, `execute` (without verify/merge rows yet), `direct` and `--prompts`; the record format; inside `run-record.cjs`: `readJsonl(file) -> object[]` (bad lines skipped), `measure(records) -> { start, end, tokens, models, efforts, ctxStart, ctxEnd, compactions }` (dedup by `message.id`), `loadSubagents(dir, since) -> [{ id, meta, records, start, end, measured }]`, `formatWall(ms) -> string`, `renderRow(step, by, m, agentType) -> string`. Task 2 adds to these.

- [ ] **Step 1: Write the fixture and failing tests in `tests/run-record.test.cjs`**

Header and harness, as `tests/drift.test.cjs`: temp dir `T` (realpath, removed on exit), `HOME`/`USERPROFILE` = `T/home`, `delete env.CLAUDE_CODE_SESSION_ID` (the session running the test sets it), `~/.claude/device` = `mbp\n`, a git repo at `T/repo` (`git init -q`), helper `run(args, extraEnv) -> { code, out, err }` spawning `node bin/run-record.cjs` with `cwd: T/repo`.

Fixture (project dir `T/home/.claude/projects/-tmp-repo/`; timestamps `2026-11-29T<hh:mm:ss>.000Z`; every main assistant record has `model: claude-opus-5-5`, `effort: high`, `isSidechain: false`):

```js
// u(ts, text) user record; a(id, ts, usage, content?) assistant record; usage(i, o, cr, cw, th?) -> message.usage
// with output_tokens_details only when th is given; r(ts, toolUseId) user tool_result record.
const MAIN = [
  u('10:00:00', 'start the batch'),
  { type: 'user', isMeta: false, isSidechain: false, timestamp: T_('10:00:01'), message: { role: 'user', content: '<system-reminder>x</system-reminder>' } },
  a('m1', '10:00:05', usage(10, 50, 1000, 200, 5)),
  a('m1', '10:00:06', usage(10, 50, 1000, 200, 5)),           // same message.id: counted once
  'not json',
  u('10:10:00', 'owner last-round reply'),
  a('m2', '10:10:05', usage(20, 70, 3000, 400, 7)),
  { type: 'system', subtype: 'compact_boundary', isSidechain: false, timestamp: T_('10:20:00') },
  a('m3', '10:30:00', usage(1, 30, 500, 100), [bash('tu1', 'cd .claude/worktrees/alpha && sh tests/run.sh')]),
  r('10:32:00', 'tu1'),
  a('m4', '10:33:00', usage(1, 10, 600, 0), [bash('tu2', 'git merge-base --is-ancestor main alpha')]),
  r('10:33:10', 'tu2'),
  a('m5', '10:34:00', usage(1, 20, 700, 50), [bash('tu3', 'git worktree remove .claude/worktrees/alpha && git branch -D alpha')]),
  r('10:35:00', 'tu3'),
  a('m6', '10:36:00', usage(1, 1, 800, 0), [bash('tu4', 'git -C .claude/worktrees/alpha-2 log')]), // another slug's worktree (Task 2)
  r('10:36:30', 'tu4'),
];
// Subagents in sess-1/subagents/: agent-<id>.meta.json + agent-<id>.jsonl (records isSidechain: true,
// one assistant record at `first`, a final user record at `last`).
const SUBS = [
  { id: 'a1', meta: { agentType: 'general-purpose', description: 'alpha plan', spawnDepth: 1 }, first: '10:01:00', last: '10:06:00', model: 'claude-opus-5-5', effort: 'high', usage: usage(5, 100, 2000, 300, 40) },
  { id: 'a2', meta: { agentType: 'general-purpose', description: 'alpha execute', spawnDepth: 1 }, first: '10:11:00', last: '10:25:00', model: 'claude-opus-5-5', effort: 'high', usage: usage(6, 200, 4000, 500, 60) },
  { id: 'a3', meta: { agentType: 'general-purpose', description: 'Implement Task 1', parentAgentId: 'a2', spawnDepth: 2 }, first: '10:12:00', last: '10:20:00', model: 'claude-sonnet-5-5', effort: 'medium', usage: usage(7, 300, 1000, 100, 30) },
  { id: 'a4', meta: { agentType: 'Explore', description: 'beta execute', spawnDepth: 1 }, first: '10:12:30', last: '10:13:00', model: 'claude-haiku-4-5', usage: usage(2, 20, 100, 10) }, // no effort, no thinking
  { id: 'a5', meta: { agentType: 'general-purpose', description: 'Spec review', spawnDepth: 1 }, first: '10:15:00', last: '10:16:00', model: 'claude-opus-5-5', effort: 'high', usage: usage(1, 1, 1, 1) },
];
// Another session, written after ours so its mtime is newer: projects/-other/sess-2.jsonl,
// one assistant record with usage(999999, 1, 1, 1) and model 'claude-other'.
```

Specs in the repo: `.scratch/alpha/spec.md` = `'Status: ready-for-agent\nMerge: ask\nPlan: yes\nExecute: sdd\n\n# alpha\n'`; `.scratch/beta/spec.md` = `'Status: ready-for-agent\n\n# beta\n'`.

Assertions for this task (each `assert` message names the case):

```js
// No session: exit 2.
let x = run(['--route', 'plan', '--slug', 'alpha']);
assert.strictEqual(x.code, 2); assert.ok(x.err.includes('run-record: '));
// Unknown session: exit 2.
assert.strictEqual(run(['--route', 'plan', '--slug', 'alpha', '--session', 'nope']).code, 2);
// --prompts: owner messages only, raw timestamps, tab-separated.
x = run(['--prompts'], { CLAUDE_CODE_SESSION_ID: 'sess-1' });
assert.strictEqual(x.out, '2026-11-29T10:00:00.000Z\tstart the batch\n2026-11-29T10:10:00.000Z\towner last-round reply\n');
// Direct from the owner's last-round reply, session id from the env.
x = run(['--route', 'direct', '--slug', 'gamma', '--since', '2026-11-29T10:10:00.000Z', '--result', 'merged', '--out', path.join(T, 'd.md')], { CLAUDE_CODE_SESSION_ID: 'sess-1' });
assert.strictEqual(x.code, 0); assert.strictEqual(x.out.trim(), path.join(T, 'd.md'));
const d = fs.readFileSync(path.join(T, 'd.md'), 'utf8');
for (const line of [
  '# Run record: gamma', '- Route: Direct', '- Session: sess-1', '- Device: mbp',
  '- Start: 2026-11-29T10:10:00Z', '- End: 2026-11-29T10:36:30Z', '- Wall: 26m 30s',
  '- Model: claude-opus-5-5', '- Effort: high', '- Context size: 3420 → 801', '- Compactions: 1',
  '- Side by side: —', '- Push: —',
  '- Tokens: input 24, output 131, cache read 6100, cache write 550, thinking 7',
  '- Spec: —', '- Plan: — · Execute: — · Merge: —', '- Group: —', '- Result: merged', '- Spec fact corrected: no',
  '| direct | session | claude-opus-5-5 | high | — | 26m 30s | 24 | 131 | 6100 | 550 | 7 |',
  '| direct | subagent: alpha execute | claude-opus-5-5 | high | general-purpose | 14m 0s | 6 | 200 | 4000 | 500 | 60 |',
  '| direct | subagent: beta execute | claude-haiku-4-5 | — | Explore | 0m 30s | 2 | 20 | 100 | 10 | — |',
]) assert.ok(d.split('\n').includes(line), `direct: missing "${line}" in:\n${d}`);
assert.ok(!d.includes('alpha plan'), 'direct: a subagent started before --since is left out');
assert.ok(!d.includes('999999') && !d.includes('claude-other'), 'another session is never read');
// Plan, whole session, default path, spec read with defaults.
x = run(['--route', 'plan', '--slug', 'alpha', '--session', 'sess-1', '--result', 'planned', '--fixed', 'alpha']);
const planPath = path.join(T, 'repo', 'docs', 'runs', '2026-11-29-1000-mbp-alpha.md');
assert.strictEqual(x.code, 0); assert.strictEqual(fs.realpathSync(x.out.trim()), planPath);
const p = fs.readFileSync(planPath, 'utf8');
const kb = (Buffer.byteLength(fs.readFileSync(path.join(T, 'repo', '.scratch', 'alpha', 'spec.md'))) / 1024).toFixed(1);
for (const line of [
  '- Route: Plan', '- Start: 2026-11-29T10:00:00Z', '- End: 2026-11-29T10:36:30Z', '- Wall: 36m 30s', '- Context size: 1210 → 801',
  '- Tokens: input 34, output 181, cache read 6600, cache write 750, thinking 12',
  `- Spec: ${kb} KB`, '- Plan: yes · Execute: sdd · Merge: ask', '- Result: planned', '- Spec fact corrected: yes',
  '| plan | subagent: alpha plan | claude-opus-5-5 | high | general-purpose | 5m 0s | 5 | 100 | 2000 | 300 | 40 |',
]) assert.ok(p.split('\n').includes(line), `plan: missing "${line}" in:\n${p}`);
// Never overwritten.
const before = fs.readFileSync(planPath, 'utf8');
assert.strictEqual(run(['--route', 'plan', '--slug', 'alpha', '--session', 'sess-1']).code, 1, 'existing file: exit 1');
assert.strictEqual(fs.readFileSync(planPath, 'utf8'), before, 'existing file untouched');
// No device file: `unknown` in the name, `—` in the field.
fs.rmSync(path.join(HOME, '.claude', 'device'));
x = run(['--route', 'execute', '--slug', 'beta', '--session', 'sess-1']);
assert.ok(x.out.trim().endsWith(`2026-11-29-1000-unknown-beta.md`));
const e = fs.readFileSync(x.out.trim(), 'utf8');
assert.ok(e.includes('- Device: —') && e.includes('- Plan: yes · Execute: sdd · Merge: auto'), e);
fs.writeFileSync(path.join(HOME, '.claude', 'device'), 'mbp\n');
console.log('PASS'); // keep last; Task 2 inserts its assertions above this line
```

- [ ] **Step 2: Run it and see it fail**

Run: `node tests/run-record.test.cjs`
Expected: FAIL (`bin/run-record.cjs` does not exist: the first `run` exits non-2 with "Cannot find module").

- [ ] **Step 3: Implement `bin/run-record.cjs`**

Top comment in the style of `hooks/drift.cjs`: what it does, that the transcript format is not a public interface so every missing field prints `—`. Hand-rolled argument loop (repeatable `--slug`, `--result`, `--group`, `--fixed`). Functions as named in **Interfaces**; `measure` keys tokens by `message.id` (records without an id counted each); Context size via the shared formula with the comment `// same as contextSize() in hooks/drift.cjs: change both together`. Main-thread records = `!e.isSidechain`. Subagent `.jsonl` files whose `.meta.json` is missing still produce a row (`subagent: —`, agent type `—`). Write with `fs.writeFileSync(file, text, { flag: 'wx' })` so an existing file fails with `EEXIST` → exit 1.

- [ ] **Step 4: Create the wrappers**

`bin/run-record`, executable (`chmod +x`):
```sh
#!/bin/sh
# The run-record command (zsh, bash, Git Bash). bin/run-record.cmd is the same for PowerShell and cmd.
exec node "$(dirname "$0")/run-record.cjs" "$@"
```
`bin/run-record.cmd`:
```
@node "%~dp0run-record.cjs" %*
```

- [ ] **Step 5: Add the test to the Verification command in `docs/agents/project.md:9`**

The command becomes `sh tests/setup.test.sh && node tests/guard.test.cjs && node tests/drift.test.cjs && node tests/run-record.test.cjs`; the rest of the line unchanged.

- [ ] **Step 6: Run the tests**

Run: `node tests/run-record.test.cjs && bin/run-record --prompts --session sess-x; echo $?`
Expected: `PASS`, then `run-record: no transcript ...` on stderr and `2`.

- [ ] **Step 7: Commit**

```bash
git add bin/run-record.cjs bin/run-record bin/run-record.cmd tests/run-record.test.cjs docs/agents/project.md
git commit bin/run-record.cjs bin/run-record bin/run-record.cmd tests/run-record.test.cjs docs/agents/project.md -m "[run-record] run-record measures a session from its transcript and writes a Run record"
```

---

### Task 2: Batch attribution, verify and merge rows, Side by side

**Files:**
- Modify: `bin/run-record.cjs`
- Modify: `tests/run-record.test.cjs` (insert before the final `console.log('PASS')`)

**Interfaces:**
- Consumes: Task 1's `measure`, `loadSubagents`, `renderRow`, `formatWall`.
- Produces: `--route batch`; verify/merge rows for `batch` and `execute`; `## Other subagents`; `Side by side:`.

Rules (the spec's attribution, made exact):

- **Attribution** (`batch`): walk each subagent's `meta.parentAgentId` up to the one with none (guard against cycles and missing parents: stop); if that top one's description is exactly `<slug> plan` or `<slug> execute` for a `--slug` given, the subagent goes to that slug and step. Rows within a slug: plan rows, then execute rows, each in order of first timestamp. Everything else goes to `## Other subagents`.
- **Commands**: the main thread's `tool_use` blocks named `Bash` with `input.command`, timed by their assistant record; each one's end = the timestamp of the user record holding the `tool_result` with that `tool_use_id`, else its own start.
- **Slug token**: `(?<![\w.-])<escaped slug>(?![\w-])`. **In the worktree**: `worktrees[\\/]<escaped slug>(?![\w-])`. **Merge command**: `/\bgit\b.*\b(merge(-base)?|worktree\s+remove|branch\s+-D)\b/` and the slug token both match.
- **merge row**: from the first merge command's start to the last merge command's end; none: `—`.
- **verify row**: only when the slug has subagent rows; E = the latest end among them. Commands starting after E, in the worktree, not merge commands, and starting before the first merge command (if any): first start → last end. None, or no subagent rows: `—`.
- Verify/merge rows print `—` in Model, Effort, Agent type and every token column (their tokens are the conductor's, at the run level).
- **Side by side** (`batch`): each slug's span = earliest start to latest end over its rows that have times (verify/merge included); the largest number of spans overlapping at one instant.

- [ ] **Step 1: Add the failing assertions**

Task 1's fixture already holds `m6`/`tu4`, a command on another slug's worktree (`alpha-2`).

```js
x = run(['--route', 'batch', '--slug', 'alpha', '--slug', 'beta', '--session', 'sess-1',
  '--result', 'alpha=merged', '--result', 'beta=failed: tests', '--group', 'alpha=together', '--group', 'beta=alone',
  '--fixed', 'beta', '--push', 'not pushed: owner chose no push']);
assert.strictEqual(x.code, 0);
assert.ok(x.out.trim().endsWith(path.join('docs', 'runs', '2026-11-29-1000-mbp-batch.md')));
const b = fs.readFileSync(x.out.trim(), 'utf8');
const sec = (name) => b.split(/^## /m).find((s) => s.startsWith(name + '\n'));
for (const line of ['# Run record: batch', '- Route: Batch run', '- Side by side: 2', '- Push: not pushed: owner chose no push',
  '- Tokens: input 34, output 181, cache read 6600, cache write 750, thinking 12'])
  assert.ok(b.split('\n').includes(line), `batch: missing "${line}"`);
const al = sec('alpha').split('\n');
for (const line of ['- Group: Together', '- Result: merged', '- Spec fact corrected: no', '- Tokens: 8518',
  '| plan | subagent: alpha plan | claude-opus-5-5 | high | general-purpose | 5m 0s | 5 | 100 | 2000 | 300 | 40 |',
  '| execute | subagent: alpha execute | claude-opus-5-5 | high | general-purpose | 14m 0s | 6 | 200 | 4000 | 500 | 60 |',
  '| execute | subagent: Implement Task 1 | claude-sonnet-5-5 | medium | general-purpose | 8m 0s | 7 | 300 | 1000 | 100 | 30 |',
  '| verify | conductor | — | — | — | 2m 0s | — | — | — | — | — |',
  '| merge | conductor | — | — | — | 2m 0s | — | — | — | — | — |',
]) assert.ok(al.includes(line), `alpha: missing "${line}" in:\n${al.join('\n')}`);
const be = sec('beta').split('\n');
for (const line of ['- Group: Alone', '- Result: failed: tests', '- Spec fact corrected: yes', '- Tokens: 132',
  '| execute | subagent: beta execute | claude-haiku-4-5 | — | Explore | 0m 30s | 2 | 20 | 100 | 10 | — |',
  '| verify | conductor | — | — | — | — | — | — | — | — | — |',
  '| merge | conductor | — | — | — | — | — | — | — | — | — |',
]) assert.ok(be.includes(line), `beta: missing "${line}" in:\n${be.join('\n')}`);
assert.ok(sec('Other subagents')?.includes('| — | subagent: Spec review |'), 'unattributed subagent listed under Other');
assert.ok(!sec('alpha').includes('Spec review') && !sec('alpha').includes('alpha-2'), 'alpha-2 command is not alpha\'s');
// Execute route: verify and merge rows by the session.
x = run(['--route', 'execute', '--slug', 'alpha', '--session', 'sess-1', '--result', 'merged', '--out', path.join(T, 'e.md')]);
const ex = fs.readFileSync(path.join(T, 'e.md'), 'utf8').split('\n');
assert.ok(ex.includes('| verify | session | — | — | — | 2m 0s | — | — | — | — | — |'), ex.join('\n'));
assert.ok(ex.includes('| merge | session | — | — | — | 2m 0s | — | — | — | — | — |'), ex.join('\n'));
```

- [ ] **Step 2: Run and see it fail**

Run: `node tests/run-record.test.cjs`
Expected: FAIL at the first batch assertion (Task 1 treats `batch` as unsupported or renders no attribution).

- [ ] **Step 3: Implement the rules above in `bin/run-record.cjs`**

- [ ] **Step 4: Run the full Verification**

Run: `sh tests/setup.test.sh && node tests/guard.test.cjs && node tests/drift.test.cjs && node tests/run-record.test.cjs`
Expected: each prints its pass line; exit 0.

- [ ] **Step 5: Commit**

```bash
git commit bin/run-record.cjs tests/run-record.test.cjs -m "[run-record] run-record attributes a Batch run's subagents to specs and times each spec's verify and merge"
```

---

### Task 3: `workflow.md` — Run record at step 3, step 4 and Direct; one rule for commit prefixes

**Files:**
- Modify: `templates/workflow.md` (line 37 Direct, step 3 bullets lines 57–61, step 4 bullets lines 63–72, line 143)

- [ ] **Step 1: Direct (line 37)** — after the sentence ending "…written into the last commit's message." insert:

> After the last commit, leave a **Run record** (step 4 says how), counted from the owner's reply to the grill's last round: `run-record --prompts` lists this session's owner messages with their timestamps; run `run-record --route direct --slug <slug> --since <that reply's timestamp> --result <merged|manual>` and commit the file it names on `main` as `[<slug>] run record: direct`.

- [ ] **Step 2: Step 3** — add a bullet after "**Claim it first**…":

>    - **Run record** (`CONTEXT.md`): once `plan.md` is committed, run `run-record --route plan --slug <slug> --result planned` in `main`'s checkout, adding `--fixed <slug>` when this session corrected a fact in the spec, and commit the file it names straight onto `main` (see **Commits**) as `[<slug>] run record: plan`. `run-record` is in the kit's `bin/`, on PATH as `drift` is; it measures this session from its own transcript, so never write or edit a record by hand: when it fails (no transcript found), there is no record, and the report says so. A plan written inside a Batch run leaves none: the run's own record covers it.

- [ ] **Step 3: Step 4** — add a bullet before "- No PR.":

>    - **Run record**: after the merge and wrap-up, or the moment it stops at `Merge: manual` or with an Awaiting OS-bound verification line, run `run-record --route execute --slug <slug> --result <merged|manual|awaiting|failed: <reason>>` in `main`'s checkout, adding `--fixed <slug>` when a fact in the spec was corrected on the branch, and commit the file it names onto `main` as **Commits** says for work that is not the branch's own: `[<slug>] run record: execute`. A later session that picks up the same spec leaves a record of its own; a record is never edited. Inside a Batch run, none: the run's own record covers it.

- [ ] **Step 4: Commits prefix (line 143)** — replace the whole bullet with:

> - Prefix: `[<slug>]` for a feature — the full `.scratch/` directory name, or the slug picked for a Direct change. A commit a skill makes on its own carries the prefix that skill names (`[specs-review]`, `[rule-audit]`, `[batch-run]` and `[outcome-audit]` are each written in their own skill); `project.md` lists any other prefixes; none otherwise. Code that looks for one skill's commits matches the prefix together with that skill's own verb (e.g. `[outcome-audit] report:`), because the spec implementing a skill often takes the prefix's name as its slug.

- [ ] **Step 5: Check**

Run: `grep -c 'run-record --route' templates/workflow.md && sh tests/setup.test.sh`
Expected: `3`, then setup's pass line.

- [ ] **Step 6: Commit**

```bash
git commit templates/workflow.md -m "[run-record] workflow.md: plan, execute and Direct sessions leave a Run record; one rule for skill commit prefixes"
```

---

### Task 4: `drain` — progress at every step, subagent descriptions, grouping from Run records, the run's record

**Files:**
- Modify: `skills/drain/SKILL.md`

- [ ] **Step 1: Section 1, grouping (line 21)** — replace the bullet "it is large enough alone to take a great deal of tokens or machine resources;" with:

>   - it is large by the Run records (`CONTEXT.md`) under `docs/runs/`: a past spec's total is the sum of the `Tokens:` lines of its sections across every record, its size the largest `Spec:` among them; the rate for an `Execute:` value is the totals over the sizes of the past specs with that value, summed. This spec's estimate, that rate times its size, above twice the median past total: Alone, with the estimate in the reason. No Run record, or none with its `Execute:`: judge whether it is large enough alone to take a great deal of tokens or machine resources;

- [ ] **Step 2: Section 3, progress** — insert after the **Slots** paragraph:

> **Progress**: load `PushNotification` once, before the first spec starts (as `unattended-run.md` **End** says), and send one line at each of these: a spec's plan committed; a spec's execution handed back; each verification's result, with the reason when it fails; a spec merged, left as `manual`, failed or skipped, with the reason; `main` broken, at once. A load or a send that fails stops nothing; the final message lists what was not sent. At each of these steps and whenever a slot fills, set the Session title to `[<Device code>] batch · <done>/<total> · <slugs in flight>`, done counting merged, `manual`, failed and skipped specs.

- [ ] **Step 3: Section 3, steps 1 and 2** — in step 1 (Plan) after "a background subagent", add "with the description `<slug> plan`"; in step 2 (Execute) after "then a background subagent", add "with the description `<slug> execute`"; and in step 2's last sentence change "return only the result, the commands awaiting and any failure reason" to "return only the result, whether it corrected a fact in the spec, the commands awaiting and any failure reason". Then append to step 2: "Use the two descriptions exactly: the Run record assigns subagents to specs by them."

- [ ] **Step 4: Section 4, the run's record** — insert after the first paragraph ("Delete `.scratch/batch-run` first…"):

> **Run record** (`CONTEXT.md`), next, before the notification and the push: in `main`'s checkout run `run-record --route batch`, with `--slug <slug>` for every spec of section 1's order, `--result <slug>=<merged | manual | awaiting | failed: <reason> | skipped: <reason> | Left for the next run>` for each, `--group <slug>=<together|alone>` for each (none with `Worktree: no`), `--fixed <slug>` for each whose execution corrected a fact in the spec, and `--push "<what section 2 chose and what this run will push, or why it will not>"`. Commit the file it names on `main` as `[batch-run] run record: <n> specs`, so the push carries it. It fails (no transcript found): no record, never one by hand; the final message says so.

- [ ] **Step 5: Section 4, the final message** — in the paragraph "**The final message**, last: …", after "the push result" insert "; the Run record's path, or why there is none; the notifications not sent, if any". Change section 4's "Done when" to: "Done when: the Run record is committed or its failure noted, the push, if any, has concluded with its checks, and the final message covers every spec from section 1."

- [ ] **Step 6: Check**

Run: `grep -n 'run-record --route batch\|<slug> execute\|batch · <done>' skills/drain/SKILL.md && sh tests/setup.test.sh`
Expected: three matching lines, then setup's pass line.

- [ ] **Step 7: Commit**

```bash
git commit skills/drain/SKILL.md -m "[run-record] drain: progress notification and Session title at every step, grouping from Run records, the run leaves a Run record before its push"
```

---

### Task 5: `specs-review` — estimate from Run records first

**Files:**
- Modify: `skills/specs-review/SKILL.md:72,75`

- [ ] **Step 1: Replace the bullet at line 72** ("This repo's past `/drain` sessions on this device: …Never another device's.") with two bullets:

> - This repo's Run records (`CONTEXT.md`), every one under `docs/runs/`, whichever device wrote it: per KB of spec, each step's wall time and tokens by `Execute:`; from the Batch run records, the conducting session's Context size at start and end, its growth per spec, its compactions and how many specs ran side by side.
> - Only when there is no Run record: this repo's past `/drain` sessions on this device: the `.jsonl` files in the directory under `~/.claude/projects/` named after the absolute path of `main`'s checkout (`git worktree list`, its first line) with every character other than a letter, a digit or `-` replaced by `-`; of those, the ones whose first user message carries `<command-name>/drain</command-name>`. From them take the working time and tokens per KB of spec (from each assistant message's `usage` and the timestamps), the context the conducting session started with, and how much it grew per spec.

- [ ] **Step 2: Replace line 75** with:

> Neither a Run record nor a past `/drain` session on this device: estimate from the specs alone, and say there is no history and the confidence is low. Each estimate's basis names its source: the Run records, this device's transcripts, or the specs alone.

- [ ] **Step 3: Check**

Run: `grep -c "Never another device" skills/specs-review/SKILL.md; grep -c 'docs/runs/' skills/specs-review/SKILL.md`
Expected: `0`, then `1`.

- [ ] **Step 4: Commit**

```bash
git commit skills/specs-review/SKILL.md -m "[run-record] specs-review: the estimate reads every device's Run records first, this device's transcripts only without them"
```

---

### Task 6: Manual runs in a throwaway repo (Seams 2 and 3), kept as evidence

**Files:**
- None in the repo. Evidence goes to `<scratchpad>/run-record-evidence/` (the session's scratchpad), summarized in the task's report.

- [ ] **Step 1: The real transcript**

In a throwaway repo under the scratchpad (`git init -q -b main`, two tiny specs `.scratch/s1/spec.md`, `.scratch/s2/spec.md` with `Plan: no`, `Execute: inline`, `Merge: auto`), run the worktree's `bin/run-record --route execute --slug s1 --result merged` with this session's own `CLAUDE_CODE_SESSION_ID`. Expected: exit 0, a file under `docs/runs/`. Cross-check its run-level `Tokens:` against an independent one-off sum (a `node -e` over this session's `.jsonl`, deduped by `message.id`, `!isSidechain`) and save both outputs. They must match exactly. Also run `bin/run-record --prompts` and save its output.

- [ ] **Step 2: Seam 2, `/drain` by hand**

Follow `skills/drain/SKILL.md` sections 3 and 4 by hand in that repo for `s1` and `s2` (no push: the repo has no remote): open each worktree, dispatch each execution as a subagent with the description `<slug> execute` (each makes a one-line change and commits it), verify, merge, send the progress notifications and update the Session title where the tools exist, then write and commit the Run record with `run-record --route batch …`. Expected: `docs/runs/<…>-batch.md` committed as `[batch-run] run record: 2 specs`, both specs' execute rows attributed, verify and merge rows timed. Where `PushNotification`, `set_session_title` or spawning subagents is not available at this depth, note which in the evidence (spec allows the final message to say notifications were not sent); with no subagents, the execute rows are `—` and that is noted, not faked. Save `git log --oneline` and the record.

- [ ] **Step 3: Seam 3, `/specs-review` estimate by hand**

In the same repo, with the record from Step 2 committed, add a third tiny spec and follow `skills/specs-review/SKILL.md` section 5. Expected: every estimate's basis names the Run records, not transcripts. Save the estimate text.

- [ ] **Step 4: Final Verification**

Run: `sh tests/setup.test.sh && node tests/guard.test.cjs && node tests/drift.test.cjs && node tests/run-record.test.cjs`
Expected: all pass. Report the evidence directory's absolute path and a one-line result per step. No commit (nothing in the repo changed).
