Status: done
Merge: ask
Plan: no
Execute: inline
After: triage

# outcome-audit

## Problem Statement

Owner 現在常用 `/drain` 和整條 pipeline 做功能，但沒有人回頭看結果：一個功能 merge 之後，Owner 又因為哪裡不對要求重改的頻率有多高？重改率跟 spec 怎麼設定（`Merge:`、`Plan:`、`Execute:`、Route、大小、用的 model 和 effort）有沒有關係？agent 常在哪類事情上誤解 Owner 的話？這些資料其實都已經存在：specs、plans、commit 歷史、`Batch run failed` 行、被 revert 的 Self-applied 修正、transcript 裡 Owner 的糾正。只是沒有人整理過，所以規則沒辦法根據實際結果調整。

Owner 也有一些習慣規則看不出來：有些事每次都打字慢慢交代，其實可以包成 skill；有些 skill 做了之後根本沒在用，只是一直佔著位置。

workbot 的 curation-audit 在它的領域做過類似的事：手動觸發，讀最近 30 天的資料，產出報告和跟上一次比較的 `metrics.json`，提出建議但不自己套用。

## Solution

新增 kit skill `/outcome-audit`，跑一次 **Outcome audit**（`CONTEXT.md`）：

1. 讀這個 repo 的 specs、plans、commits、Run records，以及有 transcript 的機器上的 transcript，找出功能做完後被重改的情況，跟 spec 的設定做對照。
2. 看 Owner 的習慣：反覆打字交代的事、沒在用的 skill。
3. 寫 `report.md` 和 `metrics.json`（跟上一次比較）。
4. 每條建議寫成完整的草稿，走 **Triage**（`skills/triage.md`），提供 Apply／Request／Drop。對每個專案都該成立的，開成給 kit 的 Request。

Drift hook 在開 session 時，比照 Rule audit 提醒「該跑了」。

## User Stories

1. As an Owner, I want to run `/outcome-audit` in any repo, so that I can see how what it built actually turned out.
2. As an Owner, I want it started only by me, so that it never rewrites rules while I'm away.
3. As an Owner, I want the session-open report to remind me when an audit is due, so that "periodically" happens without my remembering.
4. As an Owner, I want it due 30 days after the last one, or once 10 more specs have merged since, so that the reminder tracks both time and volume.
5. As an Owner, I want the reminder to be one line that never runs the audit, so that whether to run it stays my call.
6. As an Owner, I want it to find features that were reworked after they merged, so that I know how often finished work wasn't really finished.
7. As an Owner, I want a later spec or commit that names an earlier slug counted as rework of it, so that explicit follow-ups are caught.
8. As an Owner, I want a different slug changing the same files within 30 days of a merge counted as likely rework, so that unnamed follow-ups are caught too.
9. As an Owner, I want a spec's own review fixes not counted as rework, so that normal finishing work is not counted as rework.
10. As an Owner, I want `Batch run failed` lines and specs stopped as `manual` counted, so that work that never landed cleanly shows up.
11. As an Owner, I want Self-applied changes that I reverted counted, so that the agent's wrong calls show up.
12. As an Owner, I want my corrections in the transcripts read on a device that has them, so that misread instructions show up even when no commit records them.
13. As an Owner, I want the report to say which devices and which period its transcripts cover, so that I know what it could not see.
14. As an Owner, I want rework compared against `Merge:`, `Plan:`, `Execute:`, Route, spec size, model and effort, so that I can see whether any setup goes with more rework.
15. As an Owner, I want Run records used when they exist and the audit to run without them, so that it works before any Run record has been written.
16. As an Owner, I want requests I typed out three or more times in 30 days, with no skill for them, suggested as new skills, so that repeated typing becomes a command.
17. As an Owner, I want skills not invoked for 14 days suggested for removal, so that unused skills don't sit there forever.
18. As an Owner, I want "invoked" to count both my `/name` and the agent calling the skill itself, so that a skill the agent uses on its own is not called unused.
19. As an Owner, I want the counts shown next to each habit suggestion, so that I judge from the numbers, not a rigid threshold.
20. As an Owner, I want an audit run in the kit to read every project's transcripts on this device and judge the kit's skills and the third-party ones the kit installs, so that skills used in other repos are counted.
21. As an Owner, I want an audit run in another repo to judge only that repo's own skills and the habits I show there, so that it stays within its own repo.
22. As an Owner, I want plugin skills left out, so that it only judges skills the kit or I control.
23. As an Owner, I want a third-party skill's removal to come out as a Request to the kit to drop it from `setup.sh`'s keep list, so that removing it actually holds on every device.
24. As an Owner, I want every recommendation laid out in full and put to me through Triage, with Apply, Request and Drop, so that I decide each one on the spot.
25. As an Owner, I want Apply offered only for a change to this repo that leaves nothing to decide, so that a quick lesson lands now instead of waiting in a queue.
26. As an Owner, I want every new-skill suggestion to be a Request, so that a new skill always gets its grill.
27. As an Owner, I want each audit to look for what should hold for every project and offer it as a Request to the kit, so that a lesson learned in one repo reaches all of them.
28. As an Owner, I want an adopted finding routed to the file read when it applies — `global.md`, `workflow.md`, a skill, `project.md` or `docs/silent-failures.md` — so that no separate "how to read the owner" file drifts away from where it's needed.
29. As an Owner, I want each audit's report and `metrics.json` committed, so that the next audit can compare with this one.
30. As an Owner, I want `metrics.json` compared with the previous audit's in the report, so that I see whether rework is going up or down.
31. As an Owner, I want dropped recommendations recorded in the report, so that the next audit doesn't raise them again for the same reason.
32. As an Owner, I want the report body in Traditional Chinese, so that I read it as I read every other report.

## Implementation Decisions

- **新 kit skill `outcome-audit`**：`disable-model-invocation: true`；`setup.sh` 會連結 `skills/` 底下每個目錄。開頭先讀 `docs/agents/workflow.md`、`docs/agents/project.md` 和 `~/.claude/kit/skills/triage.md`。Session title 的 Phase 用 `audit`。
- **期間**：從上一次 Outcome audit 的 commit（`[outcome-audit] report:`）到現在；沒有上一次就是最近 30 天。
- **重改的訊號**（跟著 git 走，哪台機器都一樣）：
  1. 後來的 spec 或 commit 提到先前的 slug；或另一個 slug 在 merge 後 30 天內改了同一批檔案。同一份 spec 自己分支上的 commit（含 review fixes）不算；merge 之後在 `main` 上記錄或驗證既有工作的 commit 也不算：`[<slug>] run record: ...`（`run-record` spec）、OS-bound verification 的通過或待驗行。
  2. `## Comments` 裡的 `Batch run failed` 行；以 `manual` 停下的 spec。
  3. Self-applied 的 commit（`[specs-review]`、`[rule-audit]` 等）被 revert。
- **transcript**（只在有的機器上讀）：這個 repo 對應的 `~/.claude/projects/<路徑>/` 底下的 `.jsonl`，路徑換算規則跟 `specs-review` 的估算相同。從中找 Owner 糾正 agent 的訊息，以及 skill 的呼叫紀錄（使用者訊息裡的 `<command-name>`，或桌面 app 記成純文字的 `/<name>`、assistant 的 Skill 工具呼叫）。報告寫明涵蓋了哪台機器、哪段期間。
- **對照**：每份 spec 的 `Merge:`、`Plan:`、`Execute:`、Route（沒有 spec、只有 commit 前綴的算 Direct）、大小（KB）；有 Run record 的，加上 model 和 effort。份數太少時照實說「樣本不足」，不硬下結論。
- **習慣面向**：
  - 新增 skill：30 天內同一類交代出現 3 次以上、而且沒有對應的 skill。
  - 移除 skill：14 天內沒被呼叫過。
  - 範圍：在 kit 裡跑時（git common dir 就是 `~/.claude/kit` 指向的那個），讀這台機器上所有專案的 transcript，評估 kit 的 skill 和 `setup.sh` 的 keep 清單裡那些第三方 skill；在其他 repo 跑時，只評估那個 repo 的 `.claude/skills`，以及 Owner 在那個 repo 裡反覆交代的事。plugin 的 skill 不評估。
  - 報告附上每一項的次數。
- **產出**：`.scratch/outcome-audit-<YYYY-MM-DD>/report.md`（內文繁體中文）和 `metrics.json`（每份 spec 的訊號，以及總計的重改率、按每種設定分組的數字），以 `[outcome-audit] report: ...` commit 到 `main`，照 `workflow.md` **Commits** 對「不屬於某個分支自己的工作」的規定。照 Probe report 的慣例：`report.md` commit 之前，這個目錄就是 Claim；commit 之後 Claim 結束，`/next` 不會把它當成 Probing。`workflow.md` **Continue** 的 Probing 那一行目前只寫 `/soak-tune`、`/ux-probe`，要一併寫上 `/outcome-audit`。
- **Triage**：每條建議寫成完整草稿（要開 Request 的，就是完整的 Request 標題和內文，照 `send-request` 的格式），走 `skills/triage.md` 的 Triage，提供 Apply、Request、Drop：
  - Apply 只限改這個 repo、而且內容完整的；在 kit 裡跑時，kit 的修改也算這個 repo。
  - 新增 skill 的建議一律只提供 Request（和 Drop）。
  - 對每個專案都該成立的建議，Request 開在 kit；第三方 skill 的移除也開在 kit，`Touches` 寫 `setup.sh` 的 keep 清單。
  - 被採用的結論照它被用到的時機分流：每個專案、每個 session → `global.md`；pipeline → `workflow.md`；某個 skill 用得到的 → 那個 skill；只有這個 repo → `project.md`；工具誤導人的 → `docs/silent-failures.md`。
  - Drop 的理由寫進報告；下一次 audit 會先讀上一份報告，避免重提。
  - Triage 結束後，把每條的裁決（Apply 的 commit、Request 的編號、Drop 的理由）補進 `report.md`，再一起 commit。
- **開 session 時的提醒**：在 Drift hook 裡比照 Rule audit 的提醒加一條：距離上一個 `[outcome-audit] report:` commit 超過 30 天，或之後 `main` 上有 10 份以上 spec 變成 `Status: done`；從沒跑過的話，`main` 上有 10 份以上 `done` 的 spec 就提醒。一行字，建議跑 `/outcome-audit`，不自己跑。算不出來時不出聲（跟 Rule audit 一樣，不是 Drift，不會 Unknown）。中文翻譯也比照 Rule audit 加一條。只認 `[outcome-audit] report:`，不認任何 `[outcome-audit]`：這份 spec 自己的 spec 和實作 commit 也帶 `[outcome-audit]`，認了就會把功能 merge 當成跑過一次 audit。
- **`CONTEXT.md`**：**Outcome audit** 詞條已在 grill 時寫好，隨第一份 commit 的 spec 一起 commit。

## Testing Decisions

- 好的測試只看外部行為：hook 印了什麼、skill 問了什麼、跑完 repo 和 issue 變成什麼樣。
- **Seam 1：Drift hook 的提醒**，沿用 `tests/drift.test.cjs` 現有的 Rule audit 提醒測試：在拋棄式 repo 建出「上一次 `[outcome-audit] report:` 超過 30 天」、「之後有 10 份 `done` 的 spec」、「從沒跑過但有 10 份 `done`」、「只有 `[outcome-audit] spec:` 之類的 commit、但有 10 份 `done`」、「都沒到期」五種狀態，確認前四種印出提醒、最後一種不印。
- **Seam 2：在 scratchpad 的拋棄式 repo 手動跑 `/outcome-audit`**：建幾份 spec 和 commit，刻意埋一個「後來的 spec 提到先前 slug」的重改、一個 30 天內改同一批檔案的重改、一個同一份 spec 自己的 review fix（不能算進去）、一條 `Batch run failed`、一個被 revert 的 `[specs-review]` commit。確認報告數字正確、`metrics.json` 寫出來了、建議以 Triage 提出且選項符合規則（新增 skill 只有 Request 和 Drop）、裁決補進了報告、commit 帶 `[outcome-audit]`。再在這台機器的 kit 裡跑一次到 Triage 那一步，看習慣面向給出的次數合不合理；回答 Drop，不送出任何 Request。
- 再跑 `project.md` 的 Verification 指令。

## Out of Scope

- 自動或排程執行。
- 讀其他機器的 transcript。
- 評估 plugin 的 skill。
- 另開 `owner-language.md` 之類專門放「怎麼理解 Owner 的話」的檔案：Owner 決定照現有機制分流。
- audit 自己寫新 skill：新 skill 一律以 Request 進 grill。
- 根據結果自動調整 drain 的 model 或 effort。

## Further Notes

- 參考：workbot 的 curation-audit（2ENTER/workbot，`.claude/skills/curation-audit/`）：只手動觸發、讀最近 30 天、產出 `report.md` 和跟上一次比較的 `metrics.json`、只提建議。
- Owner 不同意等 Run record 有資料才做：「b 只是 c 的某一類資料來源」，光是 specs、plans、commits 就有大量資料可以分析。所以這份不寫 `After: run-record`。
- 不另開 `owner-language.md` 的理由：現有規則是照「什麼時候會被用到」放的（例如 Continue 不代表授權，就寫在 Continue 那一節）；依主題集中起來，會在原處留下重複或斷開的規則，而且「什麼算 Owner 的言語」沒有清楚的界線。
- `~/.claude/skills` 底下的第三方 skill 來自 `mattpocock/skills`，裝在 `~/.agents/skills`，不在任何 repo 裡；kit 用 `setup.sh` 的 keep 清單管理要裝哪些。
- 原本要放在這份的「Request 可以開給自己」移到了 `triage`。
