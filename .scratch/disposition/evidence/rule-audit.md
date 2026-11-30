# rule-audit hand run (simulated; the owner's answers are the recommended options)

Throwaway repo: scratchpad `ra/`. Seeded: D (Pushing restates the Guard), B settled (tabs vs spaces, `[style] spec` settled spaces), B unsettled (retry once vs twice), C (remind Monke to drink water, no source), two A (How to deploy / How to release in a state section).

## Questions the agent would have asked (AskUserQuestion)
1. Triage, unsettled B (retry once/twice): laid out with the Issue's full draft; options Issue (recommended), Apply, Grill, Drop. Answer: Issue.
2. Triage, C (water reminder): no source found, recommended Issue; options Issue, Apply, Grill, Drop. Answer: Issue (run 1).
3. Lowest tier, two plain misplacements, one batch question: options `全部 Drop`, `合成一個 Issue`, `逐條問`, with the combined draft. Answer: `合成一個 Issue` (draft only, nothing sent).
No question for D or the settled B: Self-applied.

## Commits in the throwaway repo
- 98271f9 `[rule-audit] trim: Pushing section restated the Guard` (D, self-applied)
- 18ed4b9 `[rule-audit] trim: tabs copy, [style] spec settled spaces` (B settled, self-applied)
- ed0efd9 `[rule-audit] report: 2026-11-30, 6 findings, rule layer 394` (report.md + metrics.json in `.scratch/rule-audit-2026-11-30/`)
- 2c8cb06 `[rule-audit] report: 2026-11-30, 3 findings, rule layer 394` (second run, directory suffixed `-2`)

## 處置 lines, run 1 (item 4 edited to Drop to test run 2)
- #1 D 重述 Guard：Self-applied，98271f9
- #2 B tabs/spaces：Self-applied，[style] spec 已定案用 spaces，18ed4b9
- #3 B retry 次數：Issue，#101 (draft only, not sent)
- #4 C 提醒 Monke 喝水：Drop，owner 要這條提醒，刻意保留
- #5 A How to deploy：Issue（合成一個，#103 draft）
- #6 A How to release：Issue（合成一個，#103 draft）

metrics.json: A 2, B 2, C 1, D 1, self_applied 2, triage 4, issue 3. Matches the table (6 rows; 2 + 4).

## Run 2 (reads the newest `[rule-audit] report:` commit's report.md)
- Item 4 (C, Dropped, rule text unchanged so the reason holds) is not raised again; the report says so under `與上次比較`.
- D and the settled B are gone (applied). Items 3, 5, 6 recur because their outcome was Issue, not Drop: they get a comment on the open Issue, no new one.

## Observation
The Drop-suppression works only for Drop. An item whose last outcome was Issue recurs each audit until the Issue closes; triage.md's "item that is already an Issue" rule covers it (comment, no duplicate). The drift hook was dated by the `report:` commit (test below).
