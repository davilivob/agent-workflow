# Probe Disposition: hand run (Task 4)

Throwaway repo: `<scratchpad>/probe-run`. Two committed reports on `main`: `soak-tune-pool` (3 ranked recommendations: one config value `pool_size 10 -> 20`, confidence high; two confidence low; 處置 `待處置`) and `ux-probe-nums` (numbers only, 處置 `無建議`).

## Continue lookup (session 1)

`git grep -l '^待處置$' main -- '.scratch/*/report.md'` plus date and item count under 建議:

    soak-tune-pool | 2026-11-30 | items: 3

Only `soak-tune-pool` is under Awaiting disposition. `git grep -l '^無建議$'` lists `ux-probe-nums`, which is never offered. Expected: met.

## Picking it (simulated fresh session)

The agent running this task may not spawn subagents, so the "second, fresh session" is simulated: after the lookup, the Disposition started from a clean reading of only the files (the report, `unattended-run.md` **Disposition**, `triage.md` **Disposition**), with nothing carried over from the lookup. Owner questions were answered with the recommended option; nothing was sent anywhere.

- Previous report: none (no earlier `soak-tune-` report) so skipped.
- Overtaken check (`git log <report commit>..main -- app.conf`): empty, nothing overtook any item.
- Item 1 (config value): no Design decision (a measured tunable, no spec/ADR/Guard rule about it), lands complete here, check `grep 'pool_size = 20'` passes: branch 2, Self-applied, commit `fa93e16 [soak-tune-pool] self-applied: pool_size 10 -> 20`.
- Items 2 and 3: Design decisions (a retry policy, a new cache layer): branch 4, Triage. Both confidence `low` = the Lowest tier, two items: one batch question with the combined Issue draft, options `全部 Drop`, `合成一個 Issue`, `逐條問`; recommended and picked `合成一個 Issue`. Not sent (draft only).
- Filled 處置 committed: `3ac2fa4 [soak-tune-pool] disposition: 3 items`:

      1. pool_size 20: Self-applied fa93e16
      2. retry backoff rewrite: Issue (combined draft, 合成一個 Issue; not sent ...)
      3. cache layer for /search: Issue (same combined draft)

- After: `git grep -l '^待處置$'` finds nothing, so the report is gone from Awaiting disposition. Expected: met.

## Variant: `main` moved on before the pick

Copy of the repo at the report commit, then an unrelated commit on `main` setting `pool_size = 20` (`b64c259 raise pool to 20 for unrelated load fix`). `git log ecb287b..main -- app.conf` lists `b64c259`, so recommendation 1 is already done: recommended Drop, reason "overtaken by b64c259", not re-applied. Met.

## Numbers-only report

`ux-probe-nums`: 處置 is `無建議`, there is no recommendation to dispose of, and it never appears under Awaiting disposition (shown above).

## Note

The first attempt used BSD `sed -i` without a suffix, which failed and left the self-applied commit unmade; repo was reset to the report commit and redone. The results above are from the redo.
