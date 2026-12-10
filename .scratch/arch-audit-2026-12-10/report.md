# Arch audit 2026-12-10

## 範圍

- Repo 與 commit：`davilivob/agent-workflow` @ `012155b`
- 方向：Owner 未指定。依最近 300 個 commit 的熱點推定：`templates/workflow.md`、`CONTEXT.md`、`hooks/drift.cjs`、`global.md`、`skills/drain`、`skills/sync-workflow`、`skills/unattended-run.md`、`setup.sh`、`hooks/guard.cjs`、`bin/run-record.cjs`。
- HTML：`/var/folders/dv/l2vnq8vj4s57x0lk1k92t85c0000gn/T/architecture-review-20261210-141203.html`（studio 的暫存目錄，不在 repo 裡）
- 上一份報告：無

## 候選

### 1. Transcript reader（Strong）

- 檔案：`hooks/drift.cjs`（275-301、449-461）、`bin/run-record.cjs`、`skills/outcome-audit/SKILL.md`（46-52）、`skills/specs-review/SKILL.md`（79）
- 問題：Claude Code 未公開的 transcript 格式被四處各自理解。Context size 公式有兩份（`bin/run-record.cjs:41`「change both together」），原因是 `drift.cjs` 一載入就跑 CLI、不能 `require`。「哪筆算 Owner 訊息」有三種寫法。outcome-audit 要 agent 每次現寫讀取腳本，沒有測試。
- 解法：找 transcript、逐筆讀、算 usage 與 Context size、認出 Owner 訊息與 slash command，集中到一個 module；兩支程式與兩個 skill 都走它。

### 2. Channel module（Strong）

- 檔案：`templates/workflow.md`（48、125、133、139、140）、`skills/send-issue/SKILL.md`、`skills/triage.md`（9）、`skills/generate-kit-proposal/SKILL.md`、`skills/sync-workflow/SKILL.md`
- 問題：Channel 有 `gh`、`tea` 兩個 adapter，是真的 seam，但每個呼叫點成對寫出兩套指令並各自重述差異與 Unknown。同一條規則跨 3 到 4 檔修過五次（`1950240`、`68a3efa`、`dccc2f7`、`e7360f4`、`9624c87`），零測試。
- 解法：Channel 的判斷與每個操作集中成一支指令；prose 只說要做什麼。Deploy check 的 `gh run` 不收進來。與 ADR 0001 不衝突。

### 3. Continue lookups（Worth exploring）

- 檔案：`templates/workflow.md`（45-48、110-127）、`skills/drain/SKILL.md`（11-16、54）、`skills/next/SKILL.md`、`skills/specs-review/SKILL.md`、`skills/unattended-run.md`（33）、`CONTEXT.md`（Claim）
- 問題：kit 裡最大的一塊純機械判定（四種 Claim、七個群組、互斥規則）只存在 prose，agent 每次照做，`/drain` 每空一個 slot 重跑，零測試。每加一種 Claim 都跨檔改；`68d4aa6` 是分類規則互踩、事後才修。
- 解法：「每個 slug 屬於哪種 Claim、哪個群組、等誰」集中成有測試的 module。與 `CONTEXT.md` 的 Guard「The written rule stays the single source」有張力，誰是來源要 Owner 決定。

### 4. Repo-convention readers（Worth exploring）

- 檔案：`hooks/guard.cjs`（65-72）、`hooks/drift.cjs`（26-46、88-98、136-144、165-221）、`bin/run-record.cjs`（`readSpec`）、`skills/rule-audit/SKILL.md`（11）、`skills/outcome-audit/SKILL.md`（13、23）、`tests/drift.test.cjs`（60-61）
- 問題：Push policy 的讀法、spec header 的讀法、skill commit 的比對各有兩份以上，靠 9 處「change both together」註解維持。`drift.cjs` 的規則字串是 `global.md` 的副本，測試只比子字串，走偏不會紅。
- 解法：三種讀法各一個讀取處，三支程式共用；測試拿 `global.md` 對照 hook 印出的規則。

### 5. Hook entry points（Worth exploring）

- 檔案：`hooks/drift.cjs`（全檔 495 行）、`setup.sh`（section 4）、`tests/drift.test.cjs`、`tests/setup.test.sh`（69-121）、`README.md`（8）
- 問題：`drift.cjs` 一個檔裝了 Drift、到期提醒、Context size、Language check、Session title，40 次改動大半與 Drift 無關；載入即執行，別的程式不能重用。加一個 hook 要四檔同改，`c501c16` 是漏改後補的。
- 解法：各關注點成為可單獨載入與測試的 module，入口只分派；hook 清單只列一處。

### 6. Report lifecycle（Speculative）

- 檔案：`skills/rule-audit/SKILL.md`（63、80-87）、`skills/outcome-audit/SKILL.md`（13-15、101-113）、`skills/arch-audit/SKILL.md`（11-12、42）、`skills/specs-review/SKILL.md`（38）、`skills/unattended-run.md`（43-65）、`skills/triage.md`（9）、`hooks/drift.cjs`（165-221）
- 問題：Disposition 已集中在 `triage.md`，但外面那一圈（Claim、位置、commit、Previous report 找法、到期）每個 skill 各寫一次，有五種形狀。`e7360f4`、`9624c87` 各動 4 檔。
- 解法：報告的生命週期集中成一處共用規則。五種形狀有些是刻意的，統一的範圍要 Owner 決定。

看過、沒列為候選：`hooks/guard.cjs`（deep，測試全走 interface）、`bin/run-record.cjs` 的對外 interface、`skills/triage.md` 與 `skills/unattended-run.md`（已是 deep 的共用 module）、`skills/sync-workflow/classify.md`、七個 alias skill、`setup.sh` section 1-3 與 5-7、`skills/sync-workflow/SKILL.md`（步驟順序相依，拆開收益不明）。

## 處置

- 1. Transcript reader：Issue #41 https://github.com/davilivob/agent-workflow/issues/41
- 2. Channel module：Issue #42 https://github.com/davilivob/agent-workflow/issues/42
- 3. Continue lookups：Issue #43 https://github.com/davilivob/agent-workflow/issues/43
- 4. Repo-convention readers：Issue #44 https://github.com/davilivob/agent-workflow/issues/44
- 5. Hook entry points：Issue #45 https://github.com/davilivob/agent-workflow/issues/45
- 6. Report lifecycle：Issue #46 https://github.com/davilivob/agent-workflow/issues/46
