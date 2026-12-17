---
name: rule-audit
description: Run a Rule audit of this repo's own rule layer, find misplaced, duplicated, self-assigned and superseded rules, and apply the owner's marks. Use only when the owner typed /rule-audit or picked it for this repo from the Overview; a reminder that it is due is not enough. It audits the current repo only: for one picked for another repo, use the overview skill.
---

A **Rule audit** (`~/.claude/kit/CONTEXT.md`) checks this repo's own rules, never the files the kit carries in, and ends with a smaller rule layer and a committed report, not a to-do list. Read `docs/agents/workflow.md` and `docs/agents/project.md` first, where they exist, and `~/.claude/kit/skills/triage.md`. Set the Session title's Phase to `audit`.

## 1. Rule layer

List the files, with their character counts. The Drift hook (`hooks/audit-due.cjs`, `inRuleLayer`) sizes the same list for its reminder: change both together.

- Every `CLAUDE.md`, `AGENTS.md` and `CONTEXT.md` anywhere in the repo, outside `node_modules`, `.git` and `.claude/worktrees`.
- Everything under `docs/agents/` except the files the kit carries in: `workflow.md`, `issue-tracker.md`, `domain.md`. `project.md` is this repo's own and is in, except the `## Dev server` section `/sync-workflow` appends from the kit's `templates/dev-server.md`.
- `docs/silent-failures.md`, `docs/adr/`, `.claude/skills/*/SKILL.md`.
- In the kit itself (its git common dir is the one `~/.claude/kit` resolves to), also `templates/`, `skills/` and `global.md`.

Leave out the `## ` sections `/sync-workflow` writes into the root `CLAUDE.md` from the kit's `templates/claude-section.md` (outside the kit): they are the kit's. Code and other docs (README and the like) are out of scope; `ponytail-audit` covers code.

Done when: the list and its total are written in chat.

## 2. Find

One subagent reads the files in place, in this working directory: no copy, because an old copy is how stale findings start. It only analyses and changes nothing. Give it the list, the four kinds, the yardstick and the known false positives below, and ask for every finding with the fields of section 4.

**Kinds**:

- **A, misplaced**: content in a file whose job is something else, such as how to work written into a state file.
- **B, harmful duplicate**: one thing written in two places that disagree, or that will silently go stale when one is edited.
- **C, self-added rule**: a rule whose subject is the owner, or that hands the owner work, which the owner never asked for. Look for its origin in `git log -S`, the specs and grill records under `.scratch/`, and ADRs. None found: mark it "no source found".
- **D, superseded**: a rule restating what the Guard, the Drift hook, a skill or a kit rule already does.

**Yardstick**: first the repo's own description of each file's job (for example what `workflow.md` says goes into `project.md` and into `docs/silent-failures.md`). Where it has none: a state file holds only how things are now; how to do something always belongs in a rule file; two files whose occasions to be read almost coincide are merged.

**Known false positives**, never reported:

- a self-check list that repeats its own main file;
- the same hard rule stated at different levels (global, repo, skill);
- an inline legend;
- a "read this only when" note beside a routing table;
- an operating rule tightly coupled to the data it sits next to;
- a deliberate summary plus a pointer to the full text;
- anything carrying a short note that it is deliberately kept (section 6).

Done when: the subagent has handed back its findings.

## 3. Check

Open every finding's file yourself and confirm the text is there and the finding holds; drop what does not. Keep a separate list of what looks like a problem but should stay, each with why (a deliberate summary plus pointer always goes here).

Done when: every finding left was confirmed against its file.

## 4. Table

One row per finding: kind; where (file and the first few words); characters; where it should go; why, citing the yardstick it fails; whether moving or deleting it breaks a pointer elsewhere; the mark: **delete**, **trim**, or **keep**, with a one-line reason. The mark is the recommended change; the row's outcome is filled in section 6. The table goes into `report.md` (section 6) and is posted in chat.

Order by how likely the rule is to make someone act wrongly: duplicates that disagree on something that affects a decision, then dead pointers, then references by number, then plain misplacement. After the table, the list from section 3 under "Looks wrong, stays".

Done when: the table and the "stays" list are in chat.

## 5. Disposition

Every row goes through the Disposition of `~/.claude/kit/skills/triage.md` (**Previous report**, **The tree**, **Deciding "no Design decision"**, **Issues of branches 1 and 3**, **Default**, **Lowest tier**, **處置**); it is not restated here. Before the tree, read the previous report: the `report.md` of the newest `[rule-audit] report:` commit (none: skip).

- **Kinds, for the tree**: D, and A moved without rewriting, hold no Design decision: Self-applied. B is Self-applied when a commit, spec or ADR settles which copy stays (the other becomes a pointer), otherwise Triage. C with no source found goes to Triage; it is never deleted directly.
- **Lowest tier**: plain misplacement (section 4's last class).
- **Verdicts** Triage offers: Apply (the row's recommended mark), Grill, Issue, Drop. For C, Drop means the rule stays, as a keep carrying the owner's reason.

Done when: every row has an outcome, and every Triage item has the owner's verdict.

## 6. Apply and report

Self-applied rows are applied right after the table; each Triage row once answered, as its verdict says (Apply as the recommended mark, Drop as a keep, Issue and Grill as `triage.md` says).

- **Delete, trim**: one commit per item or per group of related items, `[rule-audit] <delete|trim>: <item>`, the reason in the body. Commits land as `workflow.md` **Commits** says.
- **Keep, deliberate**: add one short line where it stands saying why it stays as it is, so the next audit does not report it; commit it as `[rule-audit] keep: <item>`.

Then grep the rule layer for every file name and heading the changes removed or moved, and fix any pointer left dangling, in the same kind of commit.

Last, write `.scratch/rule-audit-<YYYY-MM-DD>/report.md` (append `-2` to the directory if one exists that day), body in Traditional Chinese: the table, `處置` with one line per row, the "Looks wrong, stays" list, and `與上次比較` (what the previous report's items became). Write `metrics.json` beside it:

```json
{ "date": "YYYY-MM-DD", "rule_layer": { "files": 0, "characters": 0 },
  "findings": { "A": 0, "B": 0, "C": 0, "D": 0 }, "self_applied": 0, "triage": 0, "issue": 0 }
```

Commit both onto `main` as `[rule-audit] report: <date>, <n> findings, rule layer <chars>`. The Drift hook dates the last audit by `keep:`, `trim:`, `delete:` or `report:`; a commit of a spec slugged `rule-audit` does not count.

Done when: every change and the report are committed, no pointer dangles, and the final report tells the owner any Self-applied change can be reverted on their word.
