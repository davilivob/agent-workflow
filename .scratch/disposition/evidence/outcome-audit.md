# outcome-audit hand run (simulated; sections 6-8 followed by the agent, owner answers = recommended option)

Throwaway repo: scratchpad `oa/`. Seeded: spec `search` merged (`12ab66e`, `ed468b4` run record), reworked by `c2706d9 [search-fix] rework search, fixes the search ranking` (a Named signal, section 3 item 1). Section 4 stood in by hand: 3 corrections of one kind, owner repeatedly said "keep replies short" (project.md line, no source). Recommendations (section 7 input):

| # | Recommendation | Signal | Tree branch |
|---|---|---|---|
| 1 | Drop the `project.md` line restating the Guard | section 3/5 | 2, Self-applied (no Design decision, lands complete here) |
| 2 | Make "keep replies short" a standing rule in `global.md` | corrections x3 | 1: changes the kit, an Issue to the kit (draft only, not sent) |
| 3 | Add a spec-setup rule: specs over 8 KB need `Plan: grill` | rework by size (Design decision, this repo) | 4, Triage |
| 4 | Rename a heading in `project.md` | single signal | 4, Triage, lowest tier (one item: ordinary question) |

## Questions the agent would have asked (AskUserQuestion)
1. Triage #3: laid out in full, recommended Issue (Design decision), options Apply, Issue, Drop (no Grill, per the skill). Answer: Issue.
2. Triage #4 (lowest tier, one item only): ordinary question, recommended Apply; options Apply, Issue, Drop. Answer: Apply.
No question for #1 (Self-applied) or #2 (Issue to the kit, its draft reviewed as send-issue section 3 says, in the same calls as the Triage questions).

## Commits in the throwaway repo
- `fa0614e [outcome-audit] self-applied: drop project.md line restating the Guard` (#1; reason in the body)
- `[outcome-audit] apply: rename heading` would carry #4 (not made; the repo is only the seed)
- `3d49d75 Revert "[outcome-audit] self-applied: drop project.md line restating the Guard"` (the owner's revert)

## 處置 lines
- #1 重複 Guard 的一行：Self-applied，fa0614e
- #2 「回覆簡短」寫進 global.md：Issue 給 kit，#NNN (draft only, not sent)
- #3 超過 8 KB 的 spec 要 Plan: grill：Issue，#NNN (draft only, not sent)
- #4 改 project.md 標題：Apply，<hash of the apply: commit>

Self-applied 1, Triage 2, Issue 2 (one drafted by branch 1, one by Triage). The final message tells the owner fa0614e can be reverted on their word.

## Section 3 item 4 on the revert
Original-commit match (`^\[[^]]+\] (self-applied|delete|trim|keep):` on `git log main --format='%H %s'`) finds only `fa0614e`. Then:

```
git log main --grep='^Revert "\[' --format='%H %s'
3d49d75... Revert "[outcome-audit] self-applied: drop project.md line restating the Guard"
revert 3d49d75 -> original fa0614e MATCHES   (via its `This reverts commit fa0614e...` line)
```
So `reverted_self_applied` = 1 for this audit.

## Observations
- Section 1's previous report is read before section 7, and section 7 only says to leave out a held Drop; no duplicate reading.
- The `Revert "[...` grep is on the revert's subject; the original is matched by the SHA in its body, so any verb works. The prefix+verb match only decides which originals count (a `reviewed:` `[specs-review]` commit does not).
- Issue and Apply hashes/numbers are placeholders: nothing was sent.
