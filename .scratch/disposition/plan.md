# Disposition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every skill whose report carries findings or recommendations ends with one Disposition (Self-applied, Issue, or Triage), its outcomes written into a 處置 section of that report.

**Architecture:** The tree and the routing method are written once, as a new `## Disposition` section of `skills/triage.md`; each skill (rule-audit, outcome-audit, the probes via `unattended-run.md`, specs-review) replaces its own routing with a pointer to it plus what is its own (its lowest tier, its default verdict, where its report lives). `templates/workflow.md` gains the matching Design decision wording, the Self-applied commit verb, and a Continue group **Awaiting disposition**. The Drift hook learns that `[rule-audit] report:` also dates a Rule audit.

**Tech Stack:** Markdown skill files; Node (`hooks/drift.cjs`, `tests/drift.test.cjs`); git.

**Spec:** `.scratch/disposition/spec.md` (Traditional Chinese). Read it before any task.

## Global Constraints

- The glossary is already on `main`: `CONTEXT.md` **Disposition**, **Design decision** (extended), **Triage**, **Self-applied**, **Probe report**, **Rule audit**, **Outcome audit** landed with the spec commit `d7ba123`. Do not edit them; only check the skills agree with them.
- Skill text is English; report bodies and section names the owner reads stay Traditional Chinese: `處置`, `待處置`, `全部 Drop`, `合成一個 Issue`, `逐條問`, `沒有要決定的，只差執行`.
- Rule-audit's own Self-applied verbs stay `delete:`, `trim:`, `keep:`.
- No cap on the number of Triage questions anywhere (rule-audit's "at most four per audit" goes).
- Default recommended verdict for an item holding a Design decision: **Issue**, **Grill** listed second. specs-review overrides it: **Grill**.
- An Issue picked from `/next` keeps its plain Triage (`workflow.md` **Issues**); it never gets a Disposition.
- soak-tune and ux-probe stay Unattended up to their report; the Disposition happens in a later session from `/next`.
- Verification command (`docs/agents/project.md`): `sh tests/setup.test.sh && node tests/guard.test.cjs && node tests/drift.test.cjs && node tests/run-record.test.cjs`, plus each changed skill run by hand in a throwaway repo under the session's scratchpad, its output kept as evidence.
- Read the files as they stand now, not as the spec describes them (spec, Further Notes): `[rule-audit] trim:` commits have landed since.
- Every commit on this branch is prefixed `[disposition]`. Commits take paths (`git commit <paths> -F -`), never the index alone; a new file is `git add <file>` first.

## Decided in this plan (technical; the spec left them to the plan)

- **Self-applied verb**: `self-applied:` for every Disposition's Self-applied commit (`[<prefix>] self-applied: <what>`), rule-audit's three verbs aside; Apply keeps `apply:`. Because outcome-audit must find reverts by prefix plus verb, and `apply:` is already Apply's.
- **Filled probe report**: `[<slug>] disposition: <n> items`, as the spec says.
- **Lowest tier, per skill**: rule-audit, the last class of its section 4 order (plain misplacement); outcome-audit, a recommendation drawn from a single signal (one feature, one correction or one habit occurrence count; the audit already has these numbers); probes, confidence `low`; specs-review, none (its findings are contradictions a Batch run would act on, so each is asked).
- **Batch only with two or more**: one item in the lowest tier is asked as an ordinary Triage question.
- **Issues of branches 1 and 3** (another repo; nothing to decide but cannot land here) are reviewed as `send-issue` section 3 says (send / edit / drop), in the same `AskUserQuestion` calls as the Triage questions; the owner sees every Issue before it is sent, as `send-issue` already requires. Branch 3's body opens its `## What` with the line `沒有要決定的，只差執行。`
- **specs-review has no report file**: its 處置 lines go into the body of its `[specs-review] reviewed:` commit, and the next specs-review reads the previous `reviewed:` commit's body for Drops.
- **Previous report** for a probe: the newest committed `.scratch/<skill>-*/report.md` on `main` of the same skill (`git log main -1 --format=%H -- '.scratch/<skill>-*/report.md'`).
- **處置 placement** in a probe report: a fifth section right after 建議.

## Review Focus

1. A probe agreed to numbers only has no recommendations: its 處置 reads `無建議`, not `待處置`, and it never shows under **Awaiting disposition**. (Task 4)
2. A pending probe report picked days later, after `main` moved on: a recommendation already done or no longer true is recommended Drop with the commit or reason that overtook it, not re-applied. (Task 4)
3. Exactly one item in the lowest tier: an ordinary Triage question, no batch question. (Task 1, exercised in Task 2's run)
4. 「合成一個 Issue」 picked in a batch: the combined Issue's full title and body are laid out before the question, so the pick is its send answer; otherwise it is reviewed before sending. (Task 1, exercised in Task 3's run)
5. First rule-audit with no previous report: 與上次比較 says there is none, and the Drift hook still dates the audit from `[rule-audit] report:` alone. (Task 2)

---

### Task 1: The shared Disposition in `triage.md` and `workflow.md`

**Files:**
- Modify: `skills/triage.md` (intro paragraph; new `## Disposition` section before `## Self-applied`; `## Self-applied` commit line)
- Modify: `templates/workflow.md` **When a grill applies** (the sentence ending "leaves nothing.") and **Commits** (the Prefix bullet)

**Interfaces:**
- Produces, for Tasks 2–5 to point at: `triage.md` **Disposition** (the tree, the routing method, **Lowest tier**, **Default**, **處置**, **Previous report**), and the verb `self-applied:`.

- [ ] **Step 1: Write `## Disposition` in `skills/triage.md`**, before `## Self-applied`, holding exactly these parts:
  - **The tree**, in order, each item taking the first that fits: (1) it would change another repo (the kit or workbot from outside the kit; in the kit, the kit's files are this repo's) → Issue there, a Proposal for the kit; (2) no Design decision and it lands complete in this session and this repo, verification passing → Self-applied; (3) no Design decision but it cannot land here → Issue in this repo, its `## What` opening with `沒有要決定的，只差執行。`; (4) otherwise → Triage, offering Apply, Grill, Issue, Drop (each skill may narrow them); (5) the lowest tier's Triage items, two or more, go as one batch.
  - **Deciding "no Design decision"** (generalised from `skills/rule-audit/SKILL.md` section 5): the extended Design decision in `~/.claude/kit/CONTEXT.md`; follow what the latest commit, spec or ADR settled (`git log -S`), failing that what the Guard, the Drift hook or the skill actually does; text that only restates a tool or another rule, or a move that keeps the meaning, is no decision; a rule about the owner, the owner boundary, a push or a deploy with no record behind it is a decision; unsure between doing more and doing less, do less (a kept line costs characters, a wrong change costs behaviour); the owner overrules any Self-applied by a revert.
  - **Issues of branches 1 and 3**: drafted as `send-issue` section 2 says and reviewed as its section 3 says, in the same `AskUserQuestion` calls as the Triage questions.
  - **Default**: an item holding a Design decision is recommended Issue, Grill second, so one report does not become stacked grills; a skill may change it.
  - **Lowest tier**: each skill names which of its own ranks is lowest, keeping its own ranking words, or names none. Two or more Triage items there: lay each out in one line, and the combined Issue's full draft, then one `AskUserQuestion` question with options `全部 Drop`, `合成一個 Issue`, `逐條問`. `逐條問` puts each through Triage as usual. One item: an ordinary Triage question.
  - **處置**: every report has a section `處置`, one line per item: the item, then its outcome — Self-applied or Apply with the commit short hash, Issue with number and URL, Grill with the spec slug or the commits it landed, Drop with the reason. A report committed before its Disposition carries the single line `待處置`; a report with no items carries `無建議`.
  - **Previous report**: before the tree, read the previous report of the same skill (each skill says where it is); leave out an item whose Drop reason there still holds.
- [ ] **Step 2: Update the rest of `skills/triage.md`**: the intro says a report's findings go through a Disposition (pointing at the new section) and an Issue goes through Triage; `## Self-applied`'s commit bullet names the message `[<prefix>] self-applied: <what>` (rule-audit's `delete:`, `trim:`, `keep:` aside).
- [ ] **Step 3: Update `templates/workflow.md`**: in **When a grill applies**, after "(copy, a single value, a Proposal applied as written)" add "or one already settled in a commit, spec or ADR" and add the sentence "Removing text that only restates what a tool or another rule already does, or moving text without changing what it says, leaves nothing too." In **Commits**' Prefix bullet, add that a skill's Self-applied commits carry the verb `self-applied:` (rule-audit: `delete:`, `trim:`, `keep:`) and a filled probe report `disposition:`.
- [ ] **Step 4: Check**: `grep -n "Disposition\|self-applied:" skills/triage.md templates/workflow.md` shows each part above; every term used is in `CONTEXT.md`; run the verification command, expect all pass.
- [ ] **Step 5: Commit** `git commit skills/triage.md templates/workflow.md -F -` with `[disposition] triage: the shared Disposition tree, routing method, 處置 section and self-applied verb`.

### Task 2: rule-audit follows the Disposition and commits a report

**Files:**
- Modify: `skills/rule-audit/SKILL.md` sections 4, 5, 6 (and the intro's "not a to-do list" sentence if it contradicts)
- Modify: `hooks/drift.cjs:165-184` (comment and the `--grep` in `auditNote`)
- Test: `tests/drift.test.cjs` (beside the `specOnly` case, ~line 312)
- Create: `.scratch/disposition/evidence/rule-audit.md`

**Interfaces:**
- Consumes: `triage.md` **Disposition** (Task 1).
- Produces: `[rule-audit] report: <date>, <n> findings, rule layer <chars>`; `.scratch/rule-audit-<YYYY-MM-DD>/report.md` and `metrics.json`.

- [ ] **Step 1: Write the failing test** in `tests/drift.test.cjs`, after the `specOnly` case:

```js
const reportOnly = clone('audit-report-only');
rules(reportOnly, { 'CLAUDE.md': 'x'.repeat(9000) }, '[rule-audit] report: 2026-12-01, 3 findings, rule layer 9000', 5);
assert.strictEqual(session(reportOnly), null, 'a `[rule-audit] report:` commit alone dates the audit');
const reportLate = clone('audit-report-late');
rules(reportLate, { 'CLAUDE.md': 'x'.repeat(100) }, '[rule-audit] report: old', 40);
expect(session(reportLate), ['rule audit: due (last one 40 days ago)'], false, 'dated by `report:`, 40 days ago');
```

- [ ] **Step 2: Run** `node tests/drift.test.cjs`. Expected: FAIL on 'a `[rule-audit] report:` commit alone dates the audit' (it reports "never run").
- [ ] **Step 3: In `hooks/drift.cjs` `auditNote`**, the grep becomes `^\\[rule-audit\\] (keep|trim|delete|report):`; the two comment lines above it name `report:` too.
- [ ] **Step 4: Run** `node tests/drift.test.cjs`. Expected: PASS.
- [ ] **Step 5: Rewrite `skills/rule-audit/SKILL.md` sections 4–6**:
  - Section 4: the table also goes into `report.md` (no longer chat only); each row's mark is the recommended change, and its Disposition outcome is filled in section 6.
  - Section 5 becomes the Disposition (`triage.md`): remove its own criterion and "At most four per audit". Kinds map: D, and A moved without rewriting, are no decision → Self-applied; B is Self-applied when a commit, spec or ADR settles which copy stays, otherwise Triage; C with no source found → Triage (never deleted directly; Drop means the rule stays, as a keep with the owner's reason). Lowest tier: plain misplacement (section 4's last class). Verdicts: Apply (the recommended mark), Grill, Issue, Drop. Before the tree, read the previous report (the newest `[rule-audit] report:` commit's `report.md`).
  - Section 6: keep the `delete:`/`trim:`/`keep:` commits and the dangling-pointer grep; replace "no audit file is committed" with: write `.scratch/rule-audit-<YYYY-MM-DD>/report.md` (body in Traditional Chinese: the table, 處置 per row, the "Looks wrong, stays" list, 與上次比較) and `metrics.json`, and commit both onto `main` as `[rule-audit] report: <date>, <n> findings, rule layer <chars>` (append `-2` to the directory if one exists that day). The Drift hook dates the last audit by `keep:`, `trim:`, `delete:` or `report:`.
  - `metrics.json` fields:

```json
{ "date": "YYYY-MM-DD", "rule_layer": { "files": 0, "characters": 0 },
  "findings": { "A": 0, "B": 0, "C": 0, "D": 0 }, "self_applied": 0, "triage": 0, "issue": 0 }
```

- [ ] **Step 6: Run the skill by hand** in a throwaway repo under the scratchpad (`git init`, a `CLAUDE.md` and a `docs/agents/project.md` seeded with: a D rule restating a hook; a B duplicate whose kept copy a commit settles; a B duplicate no record settles; a C rule about the owner with no source; two plain misplacements). Play the agent following the new text; answer each owner question with the recommended option, the batch with `合成一個 Issue` (draft only; do not send). Expected: D and the settled B are `self-applied` commits without a question; the unsettled B and C are separate Triage questions recommending Issue; the two misplacements are one batch question; `report.md` 處置 has one line per row; `metrics.json` matches the table; a second run reads the first report and does not re-raise a Dropped item. Write the questions asked, commits made and 處置 lines to `.scratch/disposition/evidence/rule-audit.md`.
- [ ] **Step 7: Run the verification command.** Expected: all pass.
- [ ] **Step 8: Commit** `git commit skills/rule-audit/SKILL.md hooks/drift.cjs tests/drift.test.cjs .scratch/disposition/evidence/rule-audit.md -F -` with `[disposition] rule-audit: Disposition with no question cap, a committed report and metrics.json, dated by report: too`.

### Task 3: outcome-audit routes its recommendations through the Disposition

**Files:**
- Modify: `skills/outcome-audit/SKILL.md` front-matter `description`, section 3 item 4, section 6 (`建議與裁決` → `處置`), section 7, section 8
- Create: `.scratch/disposition/evidence/outcome-audit.md`

**Interfaces:**
- Consumes: `triage.md` **Disposition** and the verb `self-applied:` (Task 1).

- [ ] **Step 1: Section 3 item 4, Reverted Self-applied**: the original commits are those whose subject matches `^\[[^]]+\] (self-applied|delete|trim|keep):`, plus, from before `self-applied:` existed, `[specs-review]` commits other than `reviewed:`; matched by `This reverts commit <sha>` as now.
- [ ] **Step 2: Section 7** becomes the Disposition (`triage.md`): Self-applied commits `[outcome-audit] self-applied: <what>`; Triage verdicts stay Apply, Issue, Drop as the spec says, no Grill, Issue recommended for an item holding a Design decision (a new skill: Issue or Drop; a third-party skill's removal: Issue to the kit or Drop); Apply commits `[outcome-audit] apply: <what>`. Lowest tier: a recommendation drawn from a single signal. The previous report's Drops are already read in section 1; keep that.
- [ ] **Step 3: Sections 6 and 8**: rename `建議與裁決` to `處置`, filled as `triage.md` **處置** says; `description` no longer says every recommendation goes to Triage.
- [ ] **Step 4: Run the skill's sections 6–8 by hand** in a throwaway repo seeded with a spec merged then reworked by a later commit, a correction-like owner pattern stood in by a hand-written section 4 result, and one recommendation for another repo. Expected: 處置 has at least one Self-applied (with its `self-applied:` commit), one Triage outcome and one Issue draft; a Revert of the `self-applied:` commit is found by section 3 item 4's match. Record it in `.scratch/disposition/evidence/outcome-audit.md`.
- [ ] **Step 5: Run the verification command.** Expected: all pass.
- [ ] **Step 6: Commit** `git commit skills/outcome-audit/SKILL.md .scratch/disposition/evidence/outcome-audit.md -F -` with `[disposition] outcome-audit: recommendations go through the Disposition, 處置 replaces 建議與裁決`.

### Task 4: Probe reports wait for a Disposition; `/next` lists them

**Files:**
- Modify: `skills/unattended-run.md` **Probe**: **Report** (`建議` bullet, new `處置` section), **Wrap-up** (final message's next step)
- Modify: `templates/workflow.md` **"Continue"** (new group **Awaiting disposition**, and the sentence "list six groups")
- Modify: `skills/soak-tune/SKILL.md`, `skills/ux-probe/SKILL.md` only where their intro says "never a decision" in a way that contradicts a later Disposition
- Create: `.scratch/disposition/evidence/probe.md`

**Interfaces:**
- Consumes: `triage.md` **Disposition** (Task 1).
- Produces: the marker line `待處置` under `## 處置` in a committed `.scratch/<slug>/report.md`; the commit `[<slug>] disposition: <n> items`.

- [ ] **Step 1: `unattended-run.md` Report**: in **建議**, drop "Recommendations only: never apply one. Whatever the owner adopts goes through a grill like any other change." and say the run never applies one itself; add the section **處置** after 建議, written `待處置` at the report commit, or `無建議` when agreed to numbers only.
- [ ] **Step 2: `unattended-run.md`**, a new paragraph **Disposition** after **Report**: done when the owner picks the report from `/next`, in that session, as `triage.md` says: the previous report is the same skill's newest committed `report.md`; lowest tier is confidence `low`; Self-applied happens then, `[<slug>] self-applied: <what>`; Triage offers Apply, Grill, Issue, Drop; an item that `main` has since overtaken is recommended Drop, naming what overtook it; the filled 處置 is committed onto `main` as `[<slug>] disposition: <n> items`. **Wrap-up**'s final message on the last night gives as its next step `/next`, then pick this report to dispose of it.
- [ ] **Step 3: `templates/workflow.md` Continue**: "list six groups" becomes seven; add **Awaiting disposition**: reports on `main` whose `## 處置` is the single line `待處置` (`git grep -l '^待處置$' main -- '.scratch/*/report.md'`), one line each: slug, the report commit's date, and the number of items under 建議. Picking one runs its Disposition (`~/.claude/kit/skills/unattended-run.md` **Disposition**). Probing stays as it is.
- [ ] **Step 4: Run by hand**: in a throwaway repo, commit a probe-shaped `report.md` with three ranked recommendations (one a single config value with confidence high, two with confidence low) and `待處置`, plus a second report with `無建議`. In one session, do the Continue lookup: expect only the first under Awaiting disposition. Pick it in a second, fresh session (a new subagent with only the files): expect the config value offered as Apply (or Self-applied if it holds no Design decision), the two low ones as one batch question, a `disposition:` commit, and the report then gone from Awaiting disposition. Record it in `.scratch/disposition/evidence/probe.md`.
- [ ] **Step 5: Run the verification command.** Expected: all pass.
- [ ] **Step 6: Commit** `git commit skills/unattended-run.md templates/workflow.md skills/soak-tune/SKILL.md skills/ux-probe/SKILL.md .scratch/disposition/evidence/probe.md -F -` (only the paths changed) with `[disposition] probe: reports await a Disposition, listed in /next as Awaiting disposition`.

### Task 5: specs-review uses the Disposition, defaulting to Grill

**Files:**
- Modify: `skills/specs-review/SKILL.md` front-matter `description`, sections 3, 4, 5 (the `reviewed:` commit)
- Create: `.scratch/disposition/evidence/specs-review.md`

**Interfaces:**
- Consumes: `triage.md` **Disposition** (Task 1).

- [ ] **Step 1: Section 3** becomes the Disposition (`triage.md`): no lowest tier; Self-applied commits `[specs-review] self-applied: <what>`; a finding whose fix is in another repo goes to an Issue. Before it, read the previous `[specs-review] reviewed:` commit's body for Drops.
- [ ] **Step 2: Section 4**: the Triage offers Grill (recommended, first), Issue, Drop, overriding `triage.md` **Default** so decisions are made before the Batch run; Grill keeps today's round-by-round commits and the merge rule. A spec whose finding is set aside as Issue or Drop stays in scope only if the owner says so; say which in chat.
- [ ] **Step 3: Section 5**: the `reviewed:` commit's body carries the 處置 lines (`triage.md` **處置**). The Join check in `skills/drain/SKILL.md` is unchanged; check its text does not quote specs-review's section 3 or 4 wording that changed.
- [ ] **Step 4: Run by hand** in a throwaway repo with two specs seeded with one finding of each of the six kinds (one Stale sentence, one one-sided `Overlaps:`, one Contradiction, one Undone work, one One rule would do, one Term). Expected: the stale sentence and the missing `Overlaps:` side are `self-applied:` commits without a question; the rest are Triage questions recommending Grill; the `reviewed:` commit body has one 處置 line per finding. Record it in `.scratch/disposition/evidence/specs-review.md`.
- [ ] **Step 5: Run the verification command.** Expected: all pass.
- [ ] **Step 6: Commit** `git commit skills/specs-review/SKILL.md .scratch/disposition/evidence/specs-review.md -F -` with `[disposition] specs-review: Disposition defaulting to Grill, 處置 in the reviewed: commit`.

### Wrap-up (the executing session itself, not a subagent)

- [ ] Before the merge: set the spec to `Status: done` in the last branch commit, as `workflow.md` step 4 says.
- [ ] After the merge: draft, through `send-issue`, one Issue to `2ENTER/workbot` asking its curation-audit to end with a Disposition, pointing at `~/.claude/kit/skills/triage.md` **Disposition**; the owner reviews its full text before it is sent (spec, **workbot**).
