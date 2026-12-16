Status: ready-for-agent
Merge: ask
Plan: no
Execute: inline
Issue: #43

# slugs-command

## Problem Statement

一個 repo 裡每個 slug 現在算什麼狀態（有沒有 **Claim**、屬於 Continue 的哪個群組、在等誰），只寫在 `workflow.md` 的文字裡，由 agent 每次照做。`/drain` 每空出一個 slot 就整套重跑一次，而這一塊完全沒有測試。每加一種 Claim 都要跨檔改（`409090b`、`b0e02bf`、`75c229b`、`d133cec`、`def6c44`、`0b903fc`），`68d4aa6` 是規則互相踩到、事後才修的例子。

2026-12-16 的 grill 拿這台機器上 11 個 repo 的 354 份 spec 對照現行文字，照字面判斷會出錯：

- `Status: wontfix`（Entropy `demo-2026-12`）和 `Status: needs-triage`（firehose `source-alerts`）不是 `done`，會被當成還沒做，`/drain` 可能拿去執行。
- 至少 15 個舊目錄（例如 2enter.art `game-messages`、firehose `hopper`）沒有 spec 也沒有已 commit 的 `report.md`，會被當成 Probing。
- 89 份 spec 把標題放在 `Status:` 前面，`lib/spec.cjs` 只讀到第一個空行，讀不到它們的 `Status`。
- `After:` 有的列多個 slug，有的後面接說明，有的根本不是 slug。

## Solution

新增 kit 的 `slugs` 指令，與 `channel`、`run-record` 並排在 PATH 上。它讀一個 repo，印出每個 slug 的 Claim、群組、在等誰，以及開著的 Issues。`/next`、`/drain`、`/specs-review` 都讀它的結果。

文字仍是來源：`workflow.md` 保留 Claim 與各群組的定義，以及怎麼報給 Owner；查法只存在於指令和它的測試。兩者不一致時，是指令的 bug。讀不懂的東西一律看得見（Unknown 或「Status 不明」），絕不默默當成可以開工。

## User Stories

1. As an Owner, I want every slug's state decided by one tested command, so that two sessions never classify the same slug differently.
2. As an Owner, I want the definitions of Claims and groups to stay in `workflow.md`, so that I can read how the agent judges without opening code.
3. As an Owner, I want the lookup commands written only in the command and its tests, so that the prose cannot drift from what runs.
4. As an Owner, I want only `Status: ready-for-agent` to count as work to do, so that a `/drain` never executes a spec I decided against or have not grilled.
5. As an Owner, I want a `wontfix` spec treated as finished, so that it stops showing up.
6. As an Owner, I want a spec with any other `Status`, or none, listed as Status unclear, so that a typo is visible instead of silently skipped or run.
7. As an Owner, I want Probing recognised by the probe and audit skills' own slug prefixes, so that old directories holding notes are not reported as work in progress.
8. As an Owner, I want an `After:` the command cannot read to make the spec Blocked and Unknown with the original text shown, so that nothing starts before its dependency has landed.
9. As an Owner, I want the loose `After:` forms already in my repos read correctly, so that I do not have to rewrite old specs.
10. As an Owner, I want a spec whose title comes before its `Status:` read like any other, so that older repos work unchanged.
11. As an Owner, I want each In progress slug to show which kind of Claim it has and when it last moved, so that I can decide whether to take it over.
12. As an Owner, I want Claims never judged stale by the command, so that taking one over stays my decision.
13. As an Owner, I want a branch with no spec still listed under In progress, so that a Direct change by another session is not missed.
14. As an Owner, I want each Blocked spec to say what it waits for, whether that is a real dependency or a high overlap, and whether it still needs a plan, so that I know what to unblock.
15. As an Owner, I want low and medium overlaps shown on a Ready spec, so that I see the merge risk before picking it.
16. As an Owner, I want specs awaiting an OS-bound verification listed with their commands and whether this device can run them, so that I know where to finish them.
17. As an Owner, I want probe reports awaiting a Disposition listed with their date and number of recommendations, so that none fades.
18. As an Owner, I want open Issues in the same result, with those already applied and awaiting push marked, so that I am not offered a Triage for finished work.
19. As an Owner, I want Issues shown as Unknown with the reason when the Channel fails, while every other group still appears, so that being offline does not hide local work.
20. As an Owner, I want the agent to stop and report when `slugs` itself fails, so that no untested hand lookup comes back.
21. As an Owner, I want a Batch run that loses `slugs` midway to finish what is in flight and leave the rest, so that a tool failure costs no work.
22. As an agent, I want the same result from any worktree of the repo, so that where the session sits does not change the answer.
23. As an agent conducting a Batch run, I want to leave my own queue out of the Claims, so that I do not see my own specs as someone else's.
24. As an agent, I want uncommitted specs named separately, so that `/drain` can list them as left out with the reason.
25. As an agent in the plan step, I want to ask about one slug, so that "is its dependency on `main`" is answered by the same rule.
26. As an agent, I want JSON with fixed field names, so that the report to the Owner is written from data, not parsed from text.
27. As an Owner, I want run-record and the Outcome audit to read a spec's header the same way as `slugs`, so that one spec never has two readings.
28. As an Owner on Windows, I want the command to run from PowerShell, cmd and Git Bash, so that every device works alike.
29. As an Owner, I want `setup.sh`'s PATH reminder and the README to name `slugs`, so that a new device knows it exists.

## Implementation Decisions

### 指令

- 名稱 `slugs`，node，入口同 `channel`（`sh` 檔加 `.cmd`）。
- `slugs`：整個 repo。`slugs <slug>`：只回那一個，供 step 3 與 **A real dependency** 使用，含它是否已在 `main` 上。
- `--own-batch`：不把 `.scratch/batch-run` 的內容當成 Claim，只給寫下該檔的 Batch run 用。
- 輸出 JSON。每個 slug 至少有：群組、Claim 種類與最後動靜的時間、`Merge`／`Plan`／`Execute`（缺的用 `workflow.md` 的預設值）、有沒有 plan、在等誰（每項含原文、種類 `after` 或 `overlap-high`、結果 `on main`／`waiting`／`Unknown` 與原因）、low／medium 的 Overlaps。另有 Awaiting disposition、Issues 與未 commit 的 spec。
- Exit code 同 `channel`：0 完成；1 Unknown，原因在 stderr；2 用法錯誤。Issues 讀不到不算整體失敗：exit 0，該群組標 Unknown 並附 `channel` 印出的內容。
- 唯讀：不改任何檔案、分支或 worktree，不 fetch。

### 資料來源

- spec、`plan.md`、`report.md` 以本機 `main` 上的版本為準。未 commit 的 `plan.md`、`.scratch/batch-run` 與 Probing 目錄讀 main checkout。從哪個 worktree 執行，結果都相同。
- header 是第一個 `## ` 標題之前、行首的 `<key>:` 行。`lib/spec.cjs` 改成這個讀法，`run-record` 與 `hooks/audit-due.cjs` 一併沿用；`outcome-audit` section 2 **Merge** 的指令與說明同一個 commit 改成一致。同一個 key 可以出現多次（`After:`、`Overlaps:`、`Issue:`），需要能全部取出。

### Claim

- 四種照 `workflow.md` 現行定義，同時符合多種時依序取：executing、writing the plan、queued、probing。
- Probing 多一個條件：slug 以 `soak-tune-`、`ux-probe-`、`outcome-audit-` 或 `arch-audit-` 開頭。以後新增這類 skill，要把開頭加進清單；`workflow.md` 的 Probing 定義寫明這個條件。
- detached worktree 不是 executing。除 `main` 以外的本機分支，沒有對應 spec 也列為 executing。

### 群組

- 有 Claim 的只在 In progress。其餘 spec：`done` 與 `wontfix` 不列出；有 Awaiting OS-bound verification 行的只在該群組；`ready-for-agent` 才進 Needs a plan、Ready 或 Blocked；其他值或沒有 `Status` 的進新的 **Status unclear**，附原本的值。`/drain` 不拿 Status unclear，並把它列在 left out。
- Awaiting 只認行首的 `- Awaiting OS-bound verification (<os>):`，因為 spec 會在內文引用這句話（`drain` 的 spec 就有）。冒號後面不論有沒有用反引號包住都算：Entropy 的 `hub-host-update` 與 `snapshot-interval` 沒有整段包住，只認反引號會把它們當成 Ready。

### `After:` 與 `Overlaps:`

- `After:` 接受一個或多個以逗號分隔的項目，每項是 slug 或 `<owner/repo>#<n>`，可帶反引號。項目後面的 `— 說明`、`（說明）`、`(說明)` 略過。
- 任何一段讀不懂，或指向的 slug 在 spec、分支與 commit 裡都找不到：該 spec 進 Blocked，標 Unknown，附原文。`Overlaps:` 讀不出風險等級時同樣處理。
- 「已在 `main`」照現行定義。沒有 spec 的 Direct change：`main` 上有主旨以 `[<slug>]` 開頭、且不是 `context:` 的 commit，並且該 slug 沒有 Claim。比對完整前綴，因為 `--grep=drain` 也會找到 `drain-parallel`。
- 指向 `wontfix` 的 spec：`waiting`，原因寫明它是 `wontfix`。
- 跨 repo 的項目用 `channel state`；失敗即 Unknown。
- 兩份 spec 互寫 `Overlaps: high`，而其中一份另有 `After:` 指向對方：只有寫 `After:` 的那份等（firehose `tap-status` 與 `version-compat` 就是這樣）。兩份都沒有 `After:`：都進 Blocked，原因寫明互相等待。

### 文字

- `workflow.md` 的 **Continue**：保留授權規則、Claim 與群組的定義、怎麼報給 Owner；刪掉查法，改成跑 `slugs`；加上 Status unclear，以及「`slugs` 失敗或找不到，整份結果是 Unknown：報出原因並停下，不手動查」。**A real dependency** 與 step 3 的查法同樣改用 `slugs <slug>`。
- `/drain`：section 1 與 section 3 **Lookups** 讀 `slugs`（section 3 帶 `--own-batch`）。開始前失敗就不開始；進行中失敗，in flight 的照常做完，其餘 Left for the next run，原因寫進 final message。順序與 Together／Alone 仍由 agent 判斷。
- `/next`、`/specs-review`、`unattended-run.md` 只在引用查法的地方跟著改。
- `CONTEXT.md` 的 **Claim** 補一句「由 `slugs` 指令判定」，與實作同一個分支進 `main`，因為指令存在之前這句話不成立。
- `README.md` 與 `setup.sh` 的 PATH 提示加上 `slugs`。

## Testing Decisions

- 只有一個 seam：`slugs` 的行程。測試在暫存目錄建真的 git repo，把假的 `channel` 所用的 `gh`／`tea` 放在 PATH 最前面，只檢查 stdout、stderr 與 exit code，不測內部函式。
- 案例：四種 Claim 各一與它們的優先順序；每個群組各一；Claim 與群組互斥；detached worktree；舊目錄不算 Probing；`wontfix`、`needs-triage`、沒有 `Status`；標題在前的 header；`After:` 的單項、多項、帶說明、跨 repo、讀不懂、找不到；`drain` 不因 `drain-parallel` 的 commit 而算在 `main` 上；Direct change 只有 `context:` commit 時仍算等待；互寫 `Overlaps: high`；內文引用的 Awaiting 行；`--own-batch`；`slugs <slug>`；從 worktree 執行；沒有 `main`；Channel 失敗時其他群組仍在；`Fixes #4` 不因 `Fixes #43` 而成立；CRLF。
- header 的新讀法經由既有的 `tests/run-record.test.cjs` 與 `tests/audit-due.test.cjs` 各補一個標題在前的案例。
- 前例：`tests/channel.test.cjs`（假 CLI）、`tests/helpers.cjs`（暫存 repo）。
- 手動驗證：在這台機器上的 workbot、Entropy、firehose、2enter.art、rpi-video-player 各唯讀跑一次，逐項核對結果；改過的 skill 照 `project.md` 在 scratchpad 的一次性 repo 各跑一次，`/drain` 跑到 section 2 的確認為止。輸出留作證據。

## Out of Scope

- 規定或檢查 header 的寫法：這次只管讀，寫錯的由 Status unclear 或 Unknown 顯現。
- 改寫既有的 spec。
- 把 `/drain` 的順序與 Together／Alone 分組做成程式。
- 判斷 Claim 是否過期。
- 報告型 skill 的生命週期（#46）。

## Further Notes

- 2026-12-16 由 #43 grill 而來。Owner 的決定：文字是來源、指令負責實作；Issues 收進來；只有 `ready-for-agent` 算待做；Probing 看 slug 開頭；讀不懂的 `After:` 歸 Blocked 並標 Unknown；Continue 留定義、刪查法；`slugs` 失敗就是 Unknown，不退回手動；header 讀法三處一起改；tags 的寫法不另外規定；`Merge: ask`。
- header 讀法改變後，標題在前的 89 份 spec（2enter.art、firehose、folding-status）會開始計入 Outcome audit 的到期判斷，提醒可能提早出現。這是補上漏算，不是 bug。
- 其他 repo 在 `/sync-workflow` 之前仍是舊的 `workflow.md`，但 kit 的 skill 會直接讀 `slugs`。
