# specs-review hand run (simulated; the owner's answers are the recommended options)

Throwaway repo: scratchpad `sr/`. Two specs (alpha, beta), one finding of each kind: Stale sentence (alpha uses old name Foo, specs agree on "cache"), Relationship (alpha has `Overlaps: beta`, beta lacks the reverse), Contradiction (expiry 10 vs 5 min), Undone work (beta removes the retry list alpha builds), One rule would do (each hard-codes a list), Term (beta's "Sweep" vs CONTEXT.md "Batch").

## Questions the agent would have asked (AskUserQuestion, section 4)
Four, one per Design-decision finding, each laid out in full; options in this order: Grill (recommended), Issue, Drop (no Apply, no lowest-tier batch). Answer to all: Grill. Grill rounds themselves were not simulated; the `reviewed:` lines name them as the grill would.
No question for the stale sentence and the missing `Overlaps:` side: Self-applied.

## Commits in the throwaway repo
- 6c34bec `[specs-review] self-applied: stale name Foo -> cache in alpha`
- bfbd206 `[specs-review] self-applied: beta names alpha in Overlaps:`
- 8536bf2 `[specs-review] reviewed: alpha, beta` (empty commit, body below)

## `reviewed:` body (one 處置 line per finding, 6 lines)
- Stale sentence：Self-applied，6c34bec
- Relationship：Self-applied，bfbd206
- Contradiction / Undone work / One rule would do / Term：Grill, with the round that landed each

## Next review
`git log -1 --format=%B --grep='^\[specs-review\] reviewed:' main` returns that body; a Drop line there would suppress the same finding (none Dropped in this run).

## Join check
`skills/drain/SKILL.md` refers only to "the six findings of `specs-review` section 2", unchanged; it quotes nothing from sections 3-4. No drain edit.
