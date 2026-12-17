Status: ready-for-agent
Merge: ask
Plan: no
Execute: inline

# lead-overview

## Problem Statement

`workflow.md` 過舊、Rule audit 與 Outcome audit 到期，這些提醒只在打開那個 repo 的 session 時出現。Owner 平常只從固定幾個 repo 開始工作，其他 repo 的提醒看不到，於是常忘記或記錯。

`drift` 能掃這台裝置的所有 repo，但只報 **Drift** 與過舊的 `workflow.md`，不報 audit、spec、**Claim** 與 **Issue**。想知道全局，只能一個 repo 一個 repo 打開，各跑一次 `/next`。

就算知道哪裡到期，`sync-workflow`、`rule-audit`、`outcome-audit`、`next` 都設了 `disable-model-invocation: true`，Owner 得自己到每個 repo 打指令。

## Solution

Owner 以 **Lead repo** 當起點。這種 repo 有兩個：`~/.claude/knowledge_base.conf` 的 `repo=` 指到的那個（**Knowledge base**），以及 kit 自己。在裡面開的 session 叫 **Lead session**。

- 打開 Lead session，開場報告多兩行 **Overview** 摘要：維護一行，工作一行。兩個 Lead repo 顯示同一份。
- 下 `overview` 看完整表格：`~/.claude/drift-roots` 底下的每個 repo 一列。
- Owner 用一句話挑，例如「repo-a 兩個 audit 都跑」。Lead session 在 Owner 挑了之後，才啟動那四個 skill。

Overview 每次從各 repo 現讀，不存檔。讀不到的標「無法確認」，不當成沒有。

## User Stories

1. As an Owner, I want one Overview of every repo on this device, so that I stop opening each repo to learn what is due.
2. As an Owner, I want a short summary whenever a Lead session opens, so that I see what is due without remembering to ask.
3. As an Owner, I want the same summary in both Lead repos, so that it does not matter which one I open.
4. As an Owner, I want no summary in other repos' sessions, so that long development there is not interrupted by unrelated work.
5. As an Owner, I want the summary to say so when nothing is due, so that silence never has to be interpreted.
6. As an Owner, I want to see which repos have an old `workflow.md`, so that I can sync them in one sitting.
7. As an Owner, I want to see which audits are due in which repo, so that none is months late.
8. As an Owner, I want each repo's specs and Claims counted by their Continue group, so that I know where work is waiting and where a session is already busy.
9. As an Owner, I want specs waiting for my review and reports awaiting a Disposition counted too, so that what waits on me is not hidden.
10. As an Owner, I want each repo's open Issues counted, so that what I set aside is not forgotten.
11. As an Owner, I want every scanned repo listed, blank rows included, so that I can see each one was checked.
12. As an Owner, I want repos with something due listed first, so that the blank rows do not bury them.
13. As an Owner, I want Retired repos left out but counted, so that old repos add no noise and are never silently hidden.
14. As an Owner, I want anything unreadable marked as such with its reason, so that being offline never looks like having no Issues.
15. As an Owner, I want one unreadable repo to leave every other row intact, so that a single failure does not cost me the Overview.
16. As an Owner, I want a slow Overview never to cost me the Drift report, so that the session still opens with what it shows today.
17. As an Owner, I want the Overview read live each time, so that it can never go stale.
18. As an Owner, I want a repo that never adopted the kit's workflow told apart from one that is up to date or old, so that I do not sync a repo by mistake.
19. As an Owner, I want to pick items in one sentence, so that I do not type a command in each repo.
20. As an Owner, I want nothing started until I pick it, so that the Overview stays a report.
21. As an Owner, I want only the items I named started, so that picking one audit does not set off the rest.
22. As an Owner, I want old `workflow.md` files synced one after another from the Lead session, so that I answer their questions in one place.
23. As an Owner, I want to look at another repo's Continue report from the Lead session, so that I need not open a session only to look.
24. As an Owner, I want an audit to run in a session of its own in the target repo, so that it reads that repo's transcripts and leaves the Lead session's context free.
25. As an Owner, I want two audits picked for one repo run one after the other in one session, so that they never write to the same checkout at once.
26. As an Owner, I want to keep typing these four commands myself in any repo, so that the Lead repo is the default, not the only way in.
27. As an Owner without the desktop app's session tools, I want to be told which repo to open and what to type, so that the Overview is still useful in a terminal.
28. As an agent in a target repo, I want my brief to quote the owner's pick, so that I can say where the authorization came from.
29. As an agent, I want the four skills' descriptions to say when I may call them, so that I do not start an audit because a reminder says it is due.
30. As an agent, I want the state of every repo from one tested command, so that I never assemble it by hand.
31. As an Owner on Windows, I want `overview` to run from PowerShell, cmd and Git Bash, so that every device works alike.
32. As an Owner, I want the kit's public files never to name my private repo, so that the rules can stay public.

## Implementation Decisions

### `overview` 指令

- 與 `slugs`、`channel` 並排在 kit 的 `bin/`（`sh` 入口加 `.cmd`），在任何目錄執行結果都一樣。
- 唯讀：不 fetch，不改任何檔案、分支或 worktree，不寫快取。
- 要掃的 repo 沿用 `drift` 的掃描，包括 **Retired repo** 與不存在的 root 的處理。兩個 Lead repo 若在 roots 底下，照樣各佔一列。
- 沿用現有的 reader，不重寫判斷：`workflow.md` 新舊用 Drift check 的範本比對；audit 到期用 `audit-due`；spec、Claim、Awaiting disposition、未 commit 的 spec 與 Issue 用 `slugs`（每個 repo 起一個行程，`slugs` 再經 `channel` 讀 Issue）。
- 各 repo 平行讀，沿用 `drift` 現有的並行上限。
- 輸出一種格式：繁體中文的表格，Owner 與 agent 看同一份。不加 JSON。需要細節時，到那個 repo 跑 `slugs`。
- Exit code 照 `slugs`：0 完成，個別 repo 讀不到也算；1 整份無法確認，原因在 stderr；2 用法錯誤。沒有 `drift-roots`，或底下找不到 repo：1。

完整表格（2026-12-17 Owner 選定每個 repo 都列，空白的也列）：

```
repo      sync    audit 到期      工作                         Issue
repo-a    過舊    rule、outcome   ─                            0
repo-b    過舊    outcome         2 進行中                     3
repo-c    ─       outcome         1 狀態不明                   ?
repo-d    ─       ─               7 等指定作業系統驗證         7
repo-e    未採用  ─               ─                            0
repo-f    ─       ─               ─                            0

無法確認：
- repo-c 的 Issue：gh 沒有登入
31 個 retired 沒有檢查
```

- **排列**：有事項或有讀不到的在前，其餘在後；兩段各照掃描順序。「有事項」指過舊、audit 到期、工作欄不空，或有 Issue。`未採用` 本身不算。
- **sync 欄**：
  - `過舊`：範本在那之後改過。
  - `─`：最新。kit 自己也是，因為它就是範本的來源。
  - `未採用`：沒有 `docs/agents/workflow.md`。不計入過舊。
  - `?`：有 `workflow.md` 但沒有 `Template:` 行，或該 sha 不在本機 kit。
- **audit 欄**：到期的 `rule`、`outcome`；判斷失敗或逾時是 `?`。
- **工作欄**：`slugs` 的各群組中不為零的，加上等 Owner 處理的兩種。用語：進行中、待寫 plan、可開工、卡住、狀態不明、等指定作業系統驗證、待處置、待審 spec（未 commit 的 spec）。
- **Issue 欄**：開著的數量。
- `slugs` 整個失敗：工作與 Issue 兩欄都是 `?`。只有 Channel 失敗：只有 Issue 欄是 `?`。
- 每個 `?` 在表格下方都有一行原因。

### 現有 reader 要改的

- `audit-due` 現在把「沒到期」與「判斷失敗或逾時」都當成不出聲。改成分得出這兩種：開場提醒維持不出聲，Overview 把後者標 `?`。
- 範本比對現在把「沒有檔案」、「沒有 `Template:` 行」與「最新」都回成同一個結果。改成分得出來；`drift` 與開場的 Drift 報告內容不變。
- Drift check 與 `audit-due` 開放 Overview 需要的函式。

### 開場摘要

- 由現有的 SessionStart hook 產生，不新增 hook。
- 判斷 Lead session：session 所在 repo 的 git common dir，與 kit 或 `repo=` 指到的 repo 相同。所以它們的 worktree 也算。沒有 `knowledge_base.conf`、缺 `repo=` 或不是目錄時，只有 kit 是 Lead repo。
- `repo=` 現在由 Guard 自己讀。抽到 `lib/` 成為唯一的 reader，Guard 與這裡共用；Guard 對讀不到的處理不變。
- 兩行，放在 Drift 報告之後；沒有 Drift 報告時也照樣出現：

```
維護：5 項 audit 到期（4 個 repo）、7 個 repo 的 workflow.md 過舊
工作：6 項進行中、7 項等指定作業系統驗證、2 項狀態不明、32 個 Issue
```

- 為零的項目不列。整行都是零時，寫「維護：沒有到期的」「工作：沒有待做的」。
- 有讀不到的，在那一行最後加「N 個 repo 無法確認」。
- Overview 有自己的期限 15 秒，與 Drift check 平行跑。到期還沒讀完的 repo 算無法確認；整份失敗時，只有一行「Overview：無法確認，<原因>」。兩種情況都不影響 Drift 報告。15 秒低於整個 hook 的 25 秒。
- agent 另外收到一行英文，Owner 看不到：這是 Lead session，要看全部或 Owner 挑了項目時用 `overview` skill，挑之前什麼都不啟動。

### `overview` skill

- 新 kit skill，Owner 打 `/overview`，或在對話裡要求看總表時由 agent 呼叫，所以不設 `disable-model-invocation`。
- 先跑 `overview`，把表格原樣貼出，然後停下等 Owner 挑。`overview` 失敗或找不到：報原因並停下，不手動逐一查。
- 只在 Lead session 裡能接著啟動。在其他 repo 只顯示表格。
- 只啟動 Owner 點名的 repo 與項目。「都跑」只涵蓋那句話提到的範圍；聽不出是哪個 repo 或哪一項就問。
- 在哪裡跑（2026-12-17 Owner 選定）：

| 項目 | 在哪裡 | 做法 |
| --- | --- | --- |
| `sync-workflow` | Lead session | 逐一帶目標 repo 的路徑呼叫；它本來就接受路徑 |
| `next` | Lead session | 帶目標 repo 的路徑呼叫，只報告 |
| `rule-audit`、`outcome-audit` | 目標 repo 的 session | 每個 repo 開一個；兩種都挑了，先 rule 後 outcome |

- **例外**：目標是 Guard 不讓這個 session 編輯的 repo（從 kit 的 Lead session 去 sync Knowledge base），改在目標 repo 開 session，不用 Bash 繞過 Guard。
- **開 session**：用桌面 app 的 `start_session`，`initiation` 是 `user_asked`，`cwd` 是目標 repo，`context` 是 `fresh`，`use_worktree` 明寫 `false`，因為 audit 要在 main checkout 跑，而從 worktree 裡的 Lead session 開，預設會另開 worktree。
- **brief 內容**：引用 Owner 挑選的那句話與日期；要呼叫的 skill 與順序；先照 `global.md` 處理該 repo 的 Drift 報告，處理後那項已不到期就回報並停下；問題在那個 session 裡問 Owner；結束時回報做了什麼、commit 與推送。
- 沒有 `start_session`、被拒絕，或 session 卡在等 Owner 信任資料夾：告訴 Owner 要開哪個 repo、打哪個指令。
- 報告完 `next` 之後，Owner 挑了要開工的項目怎麼派工，屬於第二份 spec。在那之前，告訴 Owner 去目標 repo 開 session。

### 四個 skill

- `sync-workflow`、`rule-audit`、`outcome-audit`、`next` 拿掉 `disable-model-invocation: true`（2026-12-17 Owner 選定）。`description` 寫明條件：只在 Owner 打了這個指令，或從 Overview 為這個 repo 挑了這一項時才用；提醒說到期不算。
- 這個條件只靠文字，沒有機制擋。Owner 知道這個代價。
- `next` 加上目標：參數給的路徑，沒有就是目前的 repo。kit 自己讀 `templates/workflow.md`。
- 短名 `/nxt`、`/sw` 不變，仍然只有 Owner 能打。

### 文字

- `global.md`：過舊的 `workflow.md` 那條「never run it yourself」加上例外，Owner 從 Overview 挑了就照 `overview` skill 做。
- Drift 報告裡三句「suggest …, do not run it」改成「只在 Owner 說了才跑」的意思。不改的話，被開啟的 audit session 一開場就會收到與 brief 相反的指示。給 Owner 看的中文不變。
- `README.md`、`setup.sh` 的 PATH 提示加上 `overview`。skill 由 `setup.sh` 現有邏輯連結。
- 不改 `templates/workflow.md`。改了會讓每個 repo 再次過舊，而這裡的規則只有 Lead session 用得到。
- ADR 0001 加一段 Amendment：Lead repo 不是當時否決的中央派工 repo。它不存任何 repo 的狀態，Issue 仍留在要改的那個 repo。
- `CONTEXT.md` 加三個詞，與實作同一個分支進 `main`，因為在那之前這些話不成立：

```
**Lead repo**:
A repo the owner starts work from, for work that may land in any repo: the Knowledge base, for planning and giving orders, and the kit, for workflow upkeep across every repo. The default starting point, never the only one: a session can still be opened in any repo. It keeps no copy of another repo's state.
_Avoid_: hub, dispatcher, conductor, control repo

**Lead session**:
A session opened in a Lead repo, its worktrees included. It opens with the Overview's summary, and may start `sync-workflow`, `rule-audit`, `outcome-audit` and `next` for another repo once the owner has picked that item from the Overview.
_Avoid_: main session, orchestrator, parent session

**Overview**:
Every repo under this device's Drift roots, Retired ones only counted, with what is due or waiting in each: an old `workflow.md`, audits due, specs and Claims by their Continue group, open Issues. Read live each time from local state and each repo's Channel, without a fetch, and never stored; what cannot be read is Unknown. A report, never leave to start anything: that takes the owner's pick. The `overview` command prints it; a Lead session opens with its summary.
_Avoid_: dashboard, roundup, status board
```

## Testing Decisions

- 好的測試只看外部行為：跑真的行程，檢查 stdout、stderr 與 exit code，不測內部函式。
- 兩個 seam，都是現有的形式：
  - `overview` 的行程。前例 `tests/slugs.test.cjs`：暫存的 HOME、真的 git repo、PATH 最前面放假的 `gh`／`tea`。
  - `drift --session` 的行程。前例 `tests/drift-check.test.cjs`、`tests/audit-due.test.cjs`，共用 `tests/helpers.cjs`。
- `overview` 的案例：過舊、最新、未採用、沒有 `Template:` 行、sha 不在本機 kit；兩種 audit 各自到期與同時到期；audit 判斷失敗是 `?`；工作欄每種用語各一；未 commit 的 spec；Channel 失敗時只有 Issue 是 `?`；沒有 `main` 的 repo 兩欄都是 `?`，其他列不受影響；空白的 repo 照列且排在後面；retired 只計數；root 不存在；沒有 `drift-roots`；執行後各 repo 沒有新的檔案，也沒有 fetch。
- `drift --session` 的案例：kit、Knowledge base 與它們的 worktree 有摘要；其他 repo 沒有；兩個 Lead repo 的摘要相同；全部為零；有無法確認的；Overview 逾時或失敗時，Drift 報告仍完整；給 agent 的英文那行不出現在 Owner 看的版本；沒有 `knowledge_base.conf`。
- 既有測試裡，以 kit 為 session repo 的案例會多出摘要，三句提醒的用字也會變，要一併更新。Guard 的測試不改就要全過，證明抽出 `repo=` 的 reader 沒有改變行為。
- 手動驗證：
  - 在這台裝置跑 `overview`，抽三個 repo 與各自的 `slugs`、開場提醒核對。
  - 各開一次兩個 Lead repo 的 session，看摘要（**Eye check**）。
  - 照 `project.md`，在 scratchpad 的一次性 repo 跑改過的 skill：從一次性的 Lead repo 挑一個 `next` 與一個 `sync-workflow`；再開一個 session 跑 `rule-audit`，確認 skill 能由 agent 呼叫、brief 引用了 Owner 的話、問題出現在那個 session。
  - 在一個 audit 到期的 repo 開一般 session，確認 agent 只提醒、不自己啟動。

## Out of Scope

- 由第二份 spec 處理：Lead session 怎麼派工、在哪裡 grill、「Commit 並開工」、什麼內容可以離開私人 repo、Guard 的放行。
- 自動跑 `sync-workflow` 或任何 audit。
- 在 Overview 報 Drift：那需要逐一 fetch，`drift` 已經在做。
- 開放其他只有 Owner 能啟動的 skill：#54。
- Outcome audit 讀開在別的 repo 的 session：#53。
- 判斷 Claim 是否過期，以及清掉舊分支造成的「進行中」。
- 掃其他裝置的 repo。

## Further Notes

### 已查證（2026-12-17，Claude Code 2.1.345，macOS）

在一次性 repo 用 `claude -p` 測代用的 skill：

- 設了 `disable-model-invocation: true` 時，agent 用 Skill 工具呼叫會被拒絕。錯誤訊息要求請使用者自己打指令，也明說不要用別的方式照做。
- 同一個 skill，提示以 `/<name>` 開頭時會執行。
- 指令前面有背景文字時不會展開，只是普通文字。`start_session` 的 `fresh` 一定要附背景，而這個 session 收到的第一則訊息就是背景在前，所以不能靠在 brief 裡寫 `/rule-audit` 啟動。
- 叫 agent 讀 `SKILL.md` 照做跑得通。不採用，因為這等於繞過上面那道限制，先試 Skill 工具的 agent 也可能因此停下。
- 拿掉那一行之後，agent 能用 Skill 工具呼叫並帶參數。

其他：

- 從別的 repo 用 `start_session` 開的 session，會載入目標 repo 的 `CLAUDE.md` 與開場 hook，也能用 `AskUserQuestion` 問 Owner。寫這份 spec 的 session 就是這樣開的。
- 這台裝置 20 個 repo（不含 retired）平行讀：兩種 audit 共 0.25 秒，`slugs` 含 Issue 共 1.6 秒。
- Guard 用編輯工具的目標路徑判斷，所以從 kit 的 session 不能編輯 Knowledge base 的 `workflow.md`（讀程式碼確認，沒有實跑）。

### 沒有查證

- 真正的四個 skill 拿掉那一行後的行為；測的是代用的 skill。
- agent 是否每次都遵守寫在 `description` 裡的條件。
- `start_session` 開到從沒在桌面 app 打開過的資料夾時會怎樣；工具說明寫會停在等 Owner 的提示。
- app 一次允許開幾個 session。
- 離線或 `tea` 連不上時要多久才失敗；15 秒的期限是為這種情況設的。
- Windows 上的速度。

### 其他

- 來源：2026-12-17 在另一個 repo 的 grill。寫這份 spec 時，Owner 另外決定三件事：四個 skill 用拿掉限制的方式開放；`sync-workflow` 與 `next` 在 Lead session 跑，audit 在目標 repo 開 session；表格列出每個 repo。
- Overview 讀的是本機的 `main`。別台裝置跑過、這台還沒拉下來的 audit，仍會顯示到期，所以 brief 要求先處理 Drift 再確認一次。
- 沒有其他未合併的 spec，所以沒有 `After:` 或 `Overlaps:`。
- #46 打算集中報告型 skill 的到期規則。若它先合併，Overview 改讀集中後的那一處。
