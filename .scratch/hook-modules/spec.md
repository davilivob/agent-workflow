Status: done
Merge: ask
Plan: yes
Execute: sdd
Issue: #44
Issue: #45
After: transcript-module

# hook-modules

## Problem Statement

kit 的 hook 與指令裡，同一件事被讀了好幾次，一個檔又裝了太多事：

- `project.md` 的 `Push:` 由 Guard 與 Drift hook 各用一個幾乎相同的 regex 讀；兩份都認檔案裡任何一行開頭的 `Push:`，不只 `## Sync` 底下那一行，這個缺口要兩處一起補。
- spec header（第一個空行之前）由 Drift hook 與 `run-record` 各讀一次；61f8d67 的 CRLF 修正就是這份重複修出來的。
- Drift hook 每次 session 開頭印出的 Drift 規則，是 `global.md` 的改寫副本；測試只比對幾個片語，`global.md` 改了，副本走偏也不會紅。
- Drift hook 一個檔有 484 行，裝了 Drift、Rule audit 與 Outcome audit 的到期提醒、Context size、Language check、Session title 五件事，共用一個可變的全域 input；最近 40 次改動大半與 Drift 無關。
- 新增一個 hook 要改四處：Drift hook、`setup.sh`（五個指令常數與五段近似的程式碼）、`tests/setup.test.sh`、`README.md`；c501c16 是漏改一處後補上的。
- `tests/drift.test.cjs` 是一支 460 行、共用狀態、第一個 assert 失敗就全停的循序腳本。

## Solution

讀 `project.md` 的值與 spec header 的 code 只有一份，放在 `lib/`，與 transcript-module 的 transcript library 並排；Guard、Drift hook 與 `run-record` 都 `require` 它。Drift hook 拆成五個 module，`hooks/drift.cjs` 只分派，已安裝的 hook 指令一個字都不用改。hook 的清單只列在一個資料檔，`setup.sh` 安裝、`--check` 與測試都從它來。Drift hook 不再重述 `global.md` 的規則，只報事實與這個 repo 的 Push policy、Pull policy，並指向 `global.md`。測試照 module 拆檔，由 Node 內建的 test runner 一次跑完。

## User Stories

1. As an Owner, I want the Push policy read in one place, so that a fix to how it is read lands once for both the Guard and the Drift hook.
2. As an Owner, I want only the `Push:` and `Pull:` lines under `## Sync` to count, so that the code matches what `global.md` says and a `Push:` quoted elsewhere in `project.md` cannot change a policy.
3. As an Owner, I want the spec header read in one place, so that a CRLF or format fix applies to the Drift hook and `run-record` at once.
4. As an Owner, I want the Guard to keep guarding when its shared file fails to load, so that a broken library never lets a push through in silence: every push asks, and the ask says the policy is unknown.
5. As an Owner, I want every push to wait for me when the Guard cannot read the policy, so that a broken install never lets a push through under `Push: auto`.
6. As an Owner, I want the Drift report to state the facts and the repo's policies without a paraphrase of `global.md`, so that the rule the agent follows has one text and cannot drift.
7. As an Owner, I want the Drift report the owner sees to stay the same facts-only message, so that nothing I read at session start changes.
8. As an agent, I want the Drift report to name the Push policy and Pull policy and point to `global.md`'s Drift rules, so that I know which of them apply without reading `project.md` myself.
9. As an Owner, I want the settings.json on every device to keep working without a migration, so that pulling the kit is enough.
10. As a kit maintainer, I want each hook feature in its own module, so that a change to the Session title does not touch the Drift check.
11. As a kit maintainer, I want the audit-due reminders in a module of their own, so that the later report-lifecycle work (#46) changes one file.
12. As a kit maintainer, I want the hook entry to only dispatch, so that a module can be loaded without running a hook.
13. As a kit maintainer, I want the hook list written once, so that adding a hook means one entry and one module, not four edits.
14. As a kit maintainer, I want `setup.sh`, `setup.sh --check` and the setup test to read the same hook list, so that they cannot disagree about which hooks exist.
15. As a kit maintainer, I want the README to point at the hook list instead of repeating it, so that it never goes stale.
16. As a kit maintainer, I want one test file per hook module with no shared state, so that one failure does not hide the others.
17. As a kit maintainer, I want the verification command to run every test file under `tests/` without listing them, so that a new test file is picked up without editing `project.md`.
18. As a kit maintainer, I want the existing Guard and `run-record` tests to pass unchanged, so that they prove the shared reader changed no behaviour.
19. As an Owner, I want this work to start only once transcript-module is on `main`, so that the three changes to the Drift hook never conflict.

## Implementation Decisions

- **Shared reader**（`lib/` 裡的新 module，與 transcript library 並排，照主題分檔）：擁有 `project.md` 的值與 spec header 的讀法。
  - Push policy 與 Pull policy：只讀 `## Sync` 段落裡（到下一個 `## ` 標題為止）行首的 `Push:`、`Pull:`；值不在允許清單、檔案讀不到、段落不存在，都是預設值（Push `ask`、Pull `ff`）。介面回傳 `{ push, pull }`。
  - spec header：第一個空行之前的行，CRLF 與 LF 都認；提供讀出 header 欄位的方法（至少 `Status:`），Drift hook 的 Outcome audit 計數與 `run-record` 共用。
  - 不丟例外，讀不到就回預設值，與現在兩份的行為一致。
- **Guard**：改 `require` shared reader 讀 Push policy。載入 shared reader 失敗時 fail closed：每一個 push 都是 `ask`（不因 `Push: auto` 放行），其他照現有規則該擋的照擋。Guard 其餘行為不變。CONTEXT.md 的 **Guard** 詞條不變：written rule 仍是唯一來源，Guard 是 backstop。
- **Drift report 的規則文字**：刪掉 Drift hook 裡 `global.md` Drift 規則的改寫副本（ask、ff、三種 push、rejected、Rebase rule）。給 agent 的文字改成：事實（behind、ahead、dirty、no upstream、Unknown，與現在相同）、這個 repo 的 Push policy 與 Pull policy、一句指向 `global.md` 的 Drift 規則（照它處理）。給 Owner 看的 `systemMessage` 不變。kit 自己那一塊與 Template 新舊的提示照現在的事實照報。
- **Drift hook 拆分**：`hooks/drift.cjs` 只解析 `--session`、`--prompt`、`--tool`、`--stop`、無參數（`drift` 指令的掃描）並分派，自己不含功能。功能各成一個 module，放 `hooks/` 底下（只有 hook 自己用，不是共用 library）：
  - Drift check：repo 與 kit 的 Drift、Template 新舊、`drift` 指令的掃描。
  - Audit due：Rule audit 與 Outcome audit 的到期提醒。
  - Session title：Device 行與 Session title 提醒。
  - Context size：Compact proposal 的提醒（Context size 公式已由 transcript-module 搬進 transcript library）。
  - Language check：Stop hook。
  - 每個 module 載入時不執行任何事，只 export 函式；hook 的 input 以參數傳入，不再是可變的全域變數。
- **已安裝的指令不變**：settings.json 裡 `node "$HOME/.claude/kit/hooks/drift.cjs" --session` 等指令形狀照舊，`bin/drift` 照舊，任何裝置不需遷移。`setup.sh` 偵測「已安裝」的方式不變。
- **Hook list**：一個 JSON 資料檔放在 `hooks/`，每筆一個 hook：事件（PreToolUse、SessionStart、UserPromptSubmit、PostToolUse、Stop）、matcher（可省略）、指令、timeout（可省略）、給 Owner 看的名稱（`setup.sh` 回報「installed the … hook」用的那個）。Guard 的三個 PreToolUse matcher 各是一筆。`setup.sh` 第 4 段原有的 node 程式改成讀它來安裝與 `--check`，五個指令常數與五段近似的程式碼刪掉。`tests/setup.test.sh` 從它取得要檢查的 hook。README 的 hook 說明改成指向它。
- **Verification 指令**（`project.md`）：改成 `sh tests/setup.test.sh && node --test 'tests/*.test.cjs'`（Node 22 的 `node --test` 不收目錄：`node --test tests/` 把 `tests/` 當成一個檔而失敗；glob 由 node 自己展開），再加上原有的「改 skill 或 template 時手動跑一次」那句不變。

## Testing Decisions

- 只測外部行為，seam 只有既有的那幾個：hook 與指令的行程。Drift hook 一律透過 `hooks/drift.cjs` 的分派入口，餵 hook JSON、檢查輸出；Guard 透過 `hooks/guard.cjs`；`run-record` 透過它的指令；`setup.sh` 透過 `tests/setup.test.sh`。shared reader 與各 module 不另外做單元測試。
- **既有斷言就是「行為不變」的證據**：`tests/guard.test.cjs`、`tests/run-record.test.cjs` 原樣通過。`tests/drift.test.cjs` 的斷言搬進新檔時照搬，只有兩類可以改：檢查規則副本片語的 `RULES`（改成檢查印出了 Push policy、Pull policy 與指向 `global.md` 的那句），以及共用狀態拆開需要的設定。
- **拆檔**：`tests/drift.test.cjs` 拆成每個 module 一支（Drift check、Audit due、Session title、Context size、Language check），各自建自己的丟棄式 `HOME` 與 repo，不共用狀態；共用的小工具（clone、advance、餵 JSON）可以放在 `tests/` 底下一個不被 `node --test` 當成測試的 helper 檔。
- **新增的測試**：
  - Push policy 與 Pull policy：`## Sync` 底下的值生效；`## Sync` 以外的 `Push: auto` 不生效（Guard 與 Drift hook 各驗一次）；沒有 `## Sync`、值不認得、CRLF，都是預設值。
  - spec header：CRLF 的 header 讀得到 `Status: done`；正文裡的 `Status: done` 不算。
  - Guard fail closed：把 Guard 複製到一個沒有 shared reader 的暫存目錄執行，`Push: auto` 的 repo 裡 push `main` 得到 `ask`，`git push --force` 仍被擋。
  - Hook list：`setup.sh` 在空的 settings.json 裝出清單裡每一筆，且只裝一次；`--check` 回報缺的那一筆，名稱與清單一致。
- Prior art：`tests/guard.test.cjs`、`tests/drift.test.cjs` 的丟棄式 bare remote 與 `spawnSync`；`tests/run-record.test.cjs` 的丟棄式 `HOME`。

## Out of Scope

- code 與 SKILL.md prose 成對的比對（rule-audit 的 rule layer、outcome-audit 的 `[outcome-audit] report:` 比對與 spec header 讀法）：留給 #46，已在 #46 留言。
- Channel（gh／tea）的集中（#42）與 Continue 查詢的 module（#43）。
- 讓 skill 呼叫 shared reader 的新指令。
- Drift hook 任何事實判斷的改變（什麼算 behind、ahead、到期）。
- `setup.sh` 裡 language 規則（`global.md` 第一條的副本）。
- Context size 公式與 transcript 的讀法：transcript-module 的範圍。

## Further Notes

- Grill 的決定（2026-12-10，Issue #44、#45 合併）：
  - shared reader 放 `lib/`，因為 transcript-module 已把它定為 hook 與指令之外的共用 library。
  - Guard 可以依賴它但 fail closed，因為只留一個讀取處是 #44 的目的，backstop 壞掉時不能無聲放行：`Push: owner` 這時是 `ask` 而不是 deny，由提示說明 policy 讀不到（#51）。
  - 規則副本改成只報事實加指向，因為 `global.md` 每個 session 都在 system prompt，副本只會走偏；接受的代價是規則不再緊貼報告。
  - `Push:` 收窄到 `## Sync`，因為讀取處只剩一個，收窄只要改一處。
  - 指令形狀不變，免得各裝置遷移。
  - hook list 用 JSON 資料檔，因為 `setup.sh` 已用 node 寫 settings.json，讀 JSON 不多依賴。
  - 測試改用 `node --test`，新檔不必再改 `project.md`。
  - 合成一份 spec，因為兩張都重寫 Drift hook，分兩份會連續重寫同一檔。
  - `Merge: ask`，因為會改到 Guard，且合進去後每台裝置的每個 session 都立刻跑新 hook。
- 與 transcript-module 的關係：它也改 Drift hook（Context size 改走 transcript library）與 `run-record`。這份的 plan 要等它的 spec 在 `main` 上是 `Status: done` 才寫。
