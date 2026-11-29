Status: ready-for-agent
Merge: ask
Plan: yes
Execute: sdd
Overlaps: triage — low: 兩份都改 `workflow.md` 和 `specs-review`，但區塊不同（這份改 step 3/4、Direct 和 specs-review 的估算；triage 改 **Requests** 和 specs-review 的發現處理）

# run-record

## Problem Statement

Owner 很常用 `/drain`，但 Batch run 一確認就無人值守，到最後一則訊息之前，Owner 不知道它跑到哪了：哪份在 plan、哪份 merge 了、哪份失敗了、`main` 有沒有壞掉，只能自己點進 session 往回捲。

跑完之後也沒有留下紀錄。花了多少時間和 token、每一步用了哪個 model 和 effort、哪份 spec 特別貴，全都只留在本機的 transcript 裡。換一台機器就看不到；一 compaction，conductor 自己也記不得。`specs-review` 的估算目前只能讀「這台機器」的 transcript，drain 第 1 節判斷「大到該單獨跑」也只能憑感覺。單獨開 session 跑的 plan、Inline、SDD 和 Direct 更是什麼都沒留下。

## Solution

- **進度回報**：Batch run 每個步驟都發一則 `PushNotification`；Session title 隨時顯示進度。
- **Run record**（`CONTEXT.md`）：每個 plan 或執行 spec 的 session（Plan、Execute、Direct、Batch run），結束時從自己的 transcript 算出實際的時間、token、model、effort，寫成一份檔案 commit 進 repo，跟著 repo 到每台機器。
- **用起來**：`specs-review` 的估算先讀 Run record；drain 第 1 節依歷史數據判斷哪份 spec 該單獨跑。

## User Stories

1. As an Owner, I want a push notification at each step of a Batch run, so that I know how it is going without opening the session.
2. As an Owner, I want a notification when a spec's plan is committed, so that I know it moved past planning.
3. As an Owner, I want a notification when a spec's execution hands back, so that I know the work is done and waiting to be verified.
4. As an Owner, I want a notification with each verification's result, so that a failing branch reaches me at once.
5. As an Owner, I want a notification when a spec is merged, left as `manual`, failed or skipped, with the reason, so that I know each spec's outcome as it happens.
6. As an Owner, I want an immediate notification when `main` breaks, so that the worst case reaches me first.
7. As an Owner, I want the existing end-of-run notification kept, so that I still get the summary.
8. As an Owner, I want the Session title to show the run's progress, such as `[studio] batch · 3/7 · <slugs in flight>`, so that a glance at the sidebar or Remote Control tells me where it is.
9. As an Owner, I want the Session title updated at every step, so that it is never stale.
10. As an Owner, I want every Batch run to leave a Run record, so that I can see afterwards what it cost.
11. As an Owner, I want every Plan session to leave a Run record, so that planning cost is measured too.
12. As an Owner, I want every Execute session, Inline or SDD, to leave a Run record, so that work outside `/drain` is measured the same way.
13. As an Owner, I want a Direct change to leave a Run record counted from my reply to the grill's last round, so that Direct can be compared with the other Routes.
14. As an Owner, I want a Run record committed in the repo, so that every device reads every device's records.
15. As an Owner, I want one Run record per session, never edited later, so that a spec picked up by two sessions has two honest records.
16. As an Owner, I want the run level of a Run record to give start and end times, the device, the conducting session's model and effort, its Context size at start and end, how many compactions, how many specs ran side by side, and the push result, so that I can judge the run as a whole.
17. As an Owner, I want each spec in a Run record to give its slug, size in KB, `Plan:`, `Execute:`, `Merge:`, Together or Alone, and its result with any reason, so that each spec's outcome sits next to its setup.
18. As an Owner, I want each step of each spec to give its wall time and tokens (input, output, cache read, cache write, thinking), so that I see where time and tokens went.
19. As an Owner, I want every subagent's model, effort and agent type recorded, so that I can later relate model and effort to results.
20. As an Owner, I want a record of whether the spec had a fact corrected while executing, so that specs that misdescribed the code show up.
21. As an Owner, I want no cost in money recorded, so that the record does not go stale when prices change.
22. As an Owner, I want the numbers measured from the transcript, never estimated by the agent, so that a compaction cannot distort them.
23. As an Owner, I want the script that measures them to run on every device the kit supports, Windows included, so that every device can write records.
24. As an Owner, I want a Batch run's record committed before its push, so that the push carries it.
25. As an Owner, I want an execution's record written after its merge, so that the merge's own cost is counted.
26. As an Owner, I want an execution stopped as `manual` or awaiting an OS-bound verification to write its record when it stops, with that result, so that stopped work is recorded too.
27. As an Owner, I want a session that never reached its end (closed outright) to leave no record rather than a guessed one, so that every record is real.
28. As an Owner, I want `/specs-review`'s estimate to read every Run record in the repo first, falling back to this device's transcripts only when there are none, so that the estimate uses every device's history.
29. As an Owner, I want `drain` section 1 to judge "large enough to run alone" from the Run records' history, so that grouping rests on numbers.
30. As an Owner, I want grouping to fall back to judgement when there are no Run records, so that a new repo still runs.
31. As an Owner, I want `/drain` not to pick models or effort on its own from the history, so that trading quality for cost stays my decision.

## Implementation Decisions

- **量測腳本**：kit 新增一支 Node 腳本（放在 `bin/`，比照 `bin/drift` 附 Windows 的 `.cmd`），給定一個 session 和要算的範圍，輸出 Run record 的內容。
  - 讀主 session 的 `.jsonl`，以及 `<session>/subagents/agent-<id>.jsonl` 和旁邊的 `.meta.json`。
  - 每則 assistant 訊息的 `message.usage`（input、output、cache read、cache write、`output_tokens_details.thinking_tokens`）、`message.model`、`effort`，以及 `timestamp`。
  - subagent 的 agentType、description（巢狀的還有 `parentAgentId`）讀 `.meta.json`；model、effort、token 和時間讀它自己的 `.jsonl`（`.meta.json` 沒有 effort，它的 `model` 只是要求的別名）。
  - 主 session 是從 `isSidechain: false` 的紀錄算；Context size 的算法跟 `hooks/drift.cjs` 的 `contextSize()` 一樣（input＋cache read＋cache write）；compaction 次數從 transcript 的 compaction 紀錄數。
  - 怎麼找到「這個 session」的 transcript，由 plan 決定，但不能靠「最新修改的檔案」，因為同一個 repo 可能有好幾個 session 同時在跑。
  - Direct 從 Owner 回覆 grill 最後一輪的那則訊息開始算：session 把那則訊息的 timestamp 傳給腳本。
- **歸帳**：drain 派 subagent 時，description 一律寫成 `<slug> plan` 或 `<slug> execute`，腳本靠 `.meta.json` 的 description 把 subagent 歸到正確的 spec 和步驟。verify 和 merge 是 conductor 自己做的：conductor 的 token 記在整次 run 那一層；每份 spec 的 verify、merge 時間，用 conductor 在那段期間、針對那份 spec 的分支或 worktree 下的指令的 timestamp 算出來；算不出來就寫 `—`，不猜。
- **Run record 的檔案**：`docs/runs/<YYYY-MM-DD-HHMM>-<device>-<slug 或 batch>.md`，Markdown，開頭是整次 run 那一層，接著每份 spec 一節、每一步一列的表格。`device` 取 Device code。放在 `docs/runs/` 而不是 `docs/agents/`，是因為 Rule audit 會把 `docs/agents/` 當成規則層；也不放在 `.scratch/<x>/`，因為沒有 spec 的話，`/next` 會把它當成 Probing。
- **欄位**：
  - 整次 run：開始／結束時間、device、主 session 的 model 與 effort、開始和結束時的 Context size、compaction 次數、實際並行了幾份（Slots 的最高值）、push 結果。
  - 每份 spec：slug、spec 大小（KB）、`Plan:`／`Execute:`／`Merge:`、Together 或 Alone（drain 以外寫 `—`）、結果（merged／manual／awaiting／failed＋原因／skipped＋原因／Left for the next run）、有沒有修正過 spec 的事實錯誤。
  - 每一步（plan／execute／verify／merge）：實際時間、token（input、output、cache read、cache write、thinking）、做這一步的是誰（conductor 或 subagent）及其 model、effort、agentType。
  - 不記費用。
- **什麼時候寫、怎麼 commit**：
  - Batch run：第 4 節刪掉 `.scratch/batch-run` 之後、發通知和 push 之前，在 `main` 上以 `[batch-run] run record: ...` commit。`[batch-run]` 由 `drain` skill 指定，不列進 `workflow.md`（見下方 **`workflow.md`**）。
  - Plan session（step 3）：commit `plan.md` 之後，在 `main` 上以 `[<slug>] run record: plan` commit。Batch run 裡的 plan 不另外寫，算在 Batch run 的紀錄裡。
  - Execute session（step 4）：merge 和 wrap-up 之後，在 `main` 上以 `[<slug>] run record: execute` commit；`Merge: manual` 停下或留下 Awaiting OS-bound verification 行時，在停下的那一刻寫，結果記 `manual` 或 `awaiting`。之後接手同一份 spec 的 session 再寫一份自己的。
  - Direct：最後一個 commit 之後，以 `[<slug>] run record: direct` commit，`Route: Direct`。
  - 這些都照 `workflow.md` **Commits** 對「不屬於某個分支自己的工作」的規定，直接落在 `main`。
- **進度回報**（只在 Batch run）：
  - `PushNotification`，一則一行：某份 spec 的 plan commit 了；某份的 execute 交回了；某份驗證通過或失敗（附原因）；某份 merged／manual／failed／skipped（附原因）；`main` 壞了（立刻發）；第 4 節原本的結束通知照舊。
  - 載入或發送失敗：不中斷 run，最後一則訊息說明哪些沒發出去。
  - Session title：`[<Device code>] batch · <已完成>/<總數> · <進行中的 slug>`，每個步驟都更新。「已完成」算 merged、manual、failed、skipped。
- **`drain` 第 1 節分組**：「大到該單獨跑」改成依 Run record 判斷：用這個 repo 過去同一種 `Execute:` 的 spec，每 KB 平均花多少 token，乘上這份 spec 的大小來估；估出來超過過去 spec 總 token 中位數的兩倍，就歸為 Alone，理由寫出估算值。沒有 Run record 時，照現在憑判斷。
- **`specs-review` 第 5 節估算**：資料來源改成先讀 `docs/runs/` 底下所有 Run record（所有機器的）；一份都沒有，才照現在讀本機 transcript；兩者都沒有，就照現在說明沒有紀錄、信心低。拿掉「永遠不讀別台機器的」那句，因為 Run record 本來就是各台機器寫的。
- **`workflow.md`**：step 3、step 4 和 Direct 各加一句「結束時寫 Run record」，指向腳本的用法；**Commits** 的前綴那一條改成通則，取代寫死的 `[specs-review]`：「`[<slug>]` 給功能；skill 自己做的 commit，用那個 skill 指定的前綴（`[specs-review]`、`[rule-audit]`、`[batch-run]`、`[outcome-audit]` 都寫在各自的 skill 裡）；程式要找某個 skill 的 commit，比對前綴加上該 skill 自己的動詞（例如 `[outcome-audit] report:`），因為實作那個 skill 的 spec 用的 slug 常跟前綴同名」。`specs-review` skill 第 3、4 節已經寫了 `[specs-review]`，不用再改。這份是 template，會經由 `/sync-workflow` 同步到每個 repo。
- **`CONTEXT.md`**：**Run record** 詞條已在 grill 時寫好，隨第一份 commit 的 spec 一起 commit。

## Testing Decisions

- 好的測試只看外部行為：給定的 transcript 會算出什麼紀錄，不看腳本內部怎麼算。
- **Seam 1：量測腳本**，新增 `tests/run-record.test.cjs`，比照 `tests/drift.test.cjs`，用自己造的小型 transcript fixture（主 session 加兩個 subagent 的 `.jsonl` 和 `.meta.json`，description 用 `<slug> plan`、`<slug> execute`），確認：token 加總正確、subagent 歸到正確的 spec 和步驟、model 和 effort 讀對、Direct 的起點之前的訊息沒算進去、遇到並行的另一個 session 的 transcript 不會誤讀、算不出來的欄位是 `—`。把它加進 `project.md` 的 Verification 指令。
- **Seam 2：在 scratchpad 的拋棄式 repo 手動跑 `/drain`**，放兩份小 spec：確認每個步驟都發了通知（或在無法推播的環境裡，最後一則訊息說明沒發出去）、Session title 有跟著更新、`docs/runs/` 多了一份紀錄、內容跟 transcript 對得上、commit 帶 `[batch-run]`、而且在 push 之前。
- **Seam 3：`/specs-review` 的估算**：同一個拋棄式 repo，放進 Seam 2 產生的 Run record 再跑一次，估算的依據寫的是 Run record，不是 transcript。
- 再跑 `project.md` 的 Verification 指令。

## Out of Scope

- probe（`/soak-tune`、`/ux-probe`）的 Run record：它們沒有「每份 spec」這一層，Probe report 已經記了預算和實際做了多少。
- 依歷史自動幫 subagent 選 model 或 effort：要等 Outcome audit 看出 model、effort 跟重改率的關係，再由 Owner 決定。
- 記錄費用。
- 沒有正常結束的 session 事後補寫紀錄。
- drain 以外的 session 發進度通知。
- 分析 Run record（那是 `outcome-audit` 和 `specs-review` 的事）。

## Further Notes

- 這份推翻了 `specs-review` spec 的 Out of Scope 裡「把估算或 run 的實際數字寫進 repo，用來校正之後的估算」那一條；`specs-review` 已經 merge，這份接手修改它的估算來源。
- Owner 原本的說法：「希望 agent 能自動回報進度」、「對每次 drain 的過程有詳細一點的紀錄，例如耗費的 token 與時間、使用的 model 與 effort」，並且要能給之後的 drain、sdd 和 specs review 參考。把範圍擴大到 drain 以外的 session，也是 Owner 的決定：「這些東西應該不會增加太多工作量，實際記錄下的資料卻是挺珍貴的，也會讓整個 workflow 更加地自律」。
- 每個步驟都發通知是 Owner 選的；一則 `PushNotification` 只要幾百 token，不構成成本問題。
- transcript 的欄位（已查過 Claude Code 目前的格式）：assistant 紀錄帶 `message.usage`、`message.model`、`effort`／`perTurnEffort`、`timestamp`、`isSidechain`；subagent 存在 `<session>/subagents/agent-<id>.jsonl`，旁邊的 `.meta.json` 有 `agentType`、`description`、`pickedEffortModel`，巢狀的（subagent 再派的）也在同一個目錄，靠 `parentAgentId` 連回上層；effort 不在 `.meta.json`，在 subagent 自己 `.jsonl` 的 assistant 紀錄上。同一則 assistant 訊息會依 content block 寫成好幾筆紀錄，`message.id` 和 `usage` 都相同，要依 `message.id` 只算一次。compaction 紀錄是 `type: "system"`、`subtype: "compact_boundary"`。格式不是公開的穩定介面，所以腳本要有測試，欄位不見時寫 `—`，不要讓腳本壞掉。
- Specs review（2026-11-29）：Owner 選了「前綴寫在各自的 skill、`workflow.md` 只留通則」，取代原本「把 `[batch-run]` 加進 **Commits** 的清單」。理由：`[rule-audit]`、`[outcome-audit]` 本來就只寫在自己的 skill／spec 裡，清單寫死會越來越不一致；而且 `[rule-audit]` 的 spec 與實作 commit 已經跟 audit 自己的 commit 撞名過一次。
