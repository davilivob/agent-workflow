Status: ready-for-agent
Merge: auto
Plan: no
Execute: inline
Issue: #41

# transcript-module

## Problem Statement

Claude Code 的 transcript 格式沒有公開，kit 裡卻有四處各自理解它：

- Context size 的公式有兩份，一份在 Drift hook，一份在 `run-record`，靠一句「change both together」的註解維持一致。當初複製的原因是 Drift hook 一載入就執行，不能被 `require`。
- 「哪一筆紀錄是 Owner 說的話」有三種寫法：Drift hook 找回合起點的判斷、`run-record --prompts` 的判斷、`/outcome-audit` 寫給 agent 看的 prose。
- 「某個 repo 的 transcript 放在哪個目錄」的編碼規則只寫在 `/outcome-audit` 與 `/specs-review` 的 prose 裡，各寫一次。
- `/outcome-audit` 每次都要 agent 在 scratchpad 現寫一支讀 transcript 的腳本，沒有測試，跑完就丟。

格式一變，四處要各改一次，其中兩處是 prose，改了也沒有測試會說它對不對。

## Solution

一個讀 transcript 的 module，kit 裡只有它知道 transcript 的格式與位置。Drift hook 與 `run-record` 用 `require` 走它；skill 透過一支新指令 `transcripts` 走它，不再教 agent 格式、也不再要 agent 寫腳本。`/specs-review` 不再讀 transcript。

**Owner message**（`CONTEXT.md` 新增的詞）只有一個定義：Owner 打字的訊息、對 agent 提問的回答、slash command；系統塞進對話的內容不算。

## User Stories

1. As an Owner, I want the transcript format understood in one place, so that a format change in Claude Code is fixed once.
2. As an Owner, I want the Context size formula to exist once, so that the Compact proposal and the Run records can never disagree.
3. As an Owner, I want one definition of an Owner message, so that an Outcome audit counts the same messages `run-record --prompts` lists.
4. As an Owner, I want system-injected records (task notifications, other sessions' reports, hook output) left out of Owner messages, so that corrections and habits are counted from my words only.
5. As an Owner, I want `/outcome-audit` to call a tested command, so that its numbers do not depend on a script written fresh each run.
6. As an Owner, I want a message a resumed or forked session copied to count once, so that habits are not inflated.
7. As an Owner, I want Skill calls counted apart for the ones I typed and the ones the agent made, subagents' included, so that the audit sees which skills are unused.
8. As an Owner, I want `run-record --prompts` to keep working as it does, so that the Direct step in every repo's `workflow.md` needs no change.
9. As an Owner, I want the Drift hook's reminders and Language check to behave exactly as before, so that this refactor changes nothing I see in a session.
10. As an Owner, I want `/specs-review` to estimate from Run records or from the specs alone, so that one fewer skill depends on the transcript format.
11. As an agent running `/outcome-audit`, I want one command per list (transcripts, Owner messages, Skill calls), so that I never open a multi-gigabyte transcript to build them.
12. As an agent in the kit, I want the command to cover every project on the device, so that the kit's audit reads what every repo's sessions did.

## Implementation Decisions

- **The module**: 一個新的共用 library，放在 hook 與指令之外的新目錄。它擁有：transcript 目錄的編碼規則（checkout 的絕對路徑裡，非字母、數字、`-` 的字元換成 `-`）、依 session id 找 transcript、列出某 repo（含它的 `--claude-worktrees-*` 目錄）或整台裝置的 transcript 與 subagent transcript、逐筆讀（整份讀，以及只讀尾端）、Context size 公式、usage 加總所需的紀錄判斷、Owner message 的分類、Skill 呼叫的辨識、回合起點的判斷。壞掉的行跳過，缺的欄位回傳空值，不丟例外：格式不是公開介面。
- **Context size**: 公式只留在 library。Drift hook 仍然只讀尾端（每次 prompt 與每次 Bash 都跑，不能讀整份），`run-record` 仍然讀整份；兩種讀法都由 library 提供。「change both together」的註解刪掉。
- **Owner message**: 以 `run-record` 現有的判斷為準，搬進 library：非 sidechain、非 meta 的 user 紀錄，分成 typed、answer（`AskUserQuestion` 的回答）、command（slash command，含桌面版把 `/<name>` 直接當文字的形式）；其他以 `<` 開頭的不算。既有的 shortcut 註解一起搬。
- **回合起點**: Drift hook 的 Language check 問的是「這一回合從哪裡開始」，不是 Owner message；它現在的寬鬆規則（任何非 meta、非 tool result 的 user 紀錄）搬進 library，行為不變。
- **`transcripts` 指令**: 放 `bin/`，比照 `drift`、`run-record` 附 `.cmd`。三支子指令，都接受 `--repo <path>`（預設是目前所在 repo 的 `main` checkout）或 `--all`（整台裝置，kit 用），以及 `--since <ISO 日期>`（只看之後修改過的檔案、之後的紀錄）：
  - `transcripts list`：一行一個 top-level transcript 的路徑。
  - `transcripts prompts`：一行一則 Owner message：時間、session id、文字（answer 前綴 `(answer)`，command 寫成 `/<name> <args>`，切到 80 字）。同一時間同一文字出現在多份 transcript 只列一次。依時間排序。
  - `transcripts skills`：一行一個 Skill 名稱與來源：次數、`owner` 或 `agent`、名稱。`owner` 是 command 類的 Owner message；`agent` 是 assistant 紀錄裡名為 `Skill` 的 `tool_use` 的 `input.skill`，subagent 的 transcript 也算。帶 `:` 的名稱照原樣輸出。
  - 不在 git repo 裡又沒給 `--all`：usage 錯誤，exit 1。沒有任何 transcript：輸出空、exit 0。
- **`run-record`**: `--prompts` 的輸出與參數不變，內部改走 library；找 transcript、讀 jsonl、Context size 也改走 library。Run record 的內容不變。
- **`/outcome-audit` 第 4 節**: 「Which」與「How」改成呼叫 `transcripts list`、`transcripts prompts`、`transcripts skills`，`--since` 帶「期間起點與 30 天前較早的那個」；kit 裡帶 `--all`。刪掉目錄編碼規則、紀錄形狀的描述與「在 scratchpad 寫腳本」。留下：只讀本裝置、「80 字不夠判斷時才打開 transcript 那一行附近」、絕不整份讀、Corrections 由 agent 從清單判斷、把涵蓋範圍寫在對話裡。
- **`/specs-review`**: 刪掉「沒有 Run record 時讀過去 `/drain` 的 transcript」那一條。沒有 Run record 就只從 spec 估，並說沒有歷史、信心低；estimate 的 basis 只剩 Run records 與 specs alone 兩種來源。
- **`setup.sh`**: 只改「把 bin 加進 PATH」那句提示裡列的指令名稱，加上 `transcripts`。`~/.claude/kit` 就是這個 repo 的 checkout，新目錄不需要新的連結。
- **`CONTEXT.md`**: 新增 **Owner message**；**Run record** 與 **Context size** 的詞條不變。
- **`project.md`**: verification 指令加上新的測試檔。

## Testing Decisions

- 只測外部行為，seam 只有一個：指令列。三支指令（Drift hook、`run-record`、`transcripts`）都是對著丟棄式 home 裡手寫的 transcript 執行、檢查輸出；library 不另外做單元測試。
- **既有測試不改斷言**：`tests/drift.test.cjs` 與 `tests/run-record.test.cjs` 原樣通過，就是「行為不變」的證據。只有測試的設定需要時才動。
- **新測試檔** `tests/transcripts.test.cjs`，比照 `tests/run-record.test.cjs` 的做法（丟棄式 `HOME`、手寫 jsonl、`spawnSync`）：
  - `list`：只列該 repo 與它的 worktree 目錄；`--all` 列全部；`--since` 排除舊檔；路徑含 `.`、`_`、空白時編碼正確。
  - `prompts`：三種 Owner message 各一；`<task-notification>` 之類、meta、sidechain、一般 tool result 不列；兩份 transcript 裡同時間同文字只列一次；80 字切斷。
  - `skills`：`owner` 與 `agent` 分開計數；subagent 的呼叫算進 `agent`；plugin 名稱帶 `:`。
  - 壞掉的行、空目錄、不在 git repo：不 crash，行為如上。
- **Skill 的驗證**（`project.md`）：在 scratchpad 下的丟棄式 repo 與丟棄式 `HOME` 跑 `/outcome-audit` 的第 4 節，確認 agent 只叫指令、沒有寫腳本，輸出留作證據。`/specs-review` 的改動是刪一條，讀過即可。

## Out of Scope

- `run-record --prompts` 改名或搬到 `transcripts`：`workflow.md` 的 Direct 步驟指名它，動它要每個 repo `/sync-workflow`。
- Drift hook 的任何行為改變，包含把回合起點改成用 Owner message 判斷。
- 讀其他裝置的 transcript。
- 2026-12-10 `/arch-audit` 報告的其他候選。

## Further Notes

- Grill 的決定（2026-12-10，Issue #41）：新增指令而不擴充 `run-record`，因為 `run-record` 的本業是寫 Run record；Owner message 以 `run-record` 的判斷為準，因為它是唯一有測試的；刪掉 `/specs-review` 的 transcript 後備，因為會走到它的只剩「跑過 `/drain` 卻沒有 Run record」的舊 repo，再跑一次就有了。
- 技術決定：library 與 CLI 都要（hook 與 `run-record` 用 `require`，skill 只能叫指令）；去重與 Skill 計數放進指令（純計數），「哪句是糾正」留給 agent。
