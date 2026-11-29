Status: ready-for-agent
Merge: ask
Plan: yes
Execute: sdd

# disposition

## Problem Statement

kit 裡有好幾個 skill 會對現行的 codebase 或運作記錄做深度調查，最後產出一份報告和一大串具體建議：`/outcome-audit`、`/rule-audit`、`/soak-tune`、`/ux-probe`，還有 workbot 的 curation-audit 和第三方的 improve-codebase-architecture。這些建議現在各走各的路，常見三種下場：

- **不了了之**：Probe report 的建議規定「一律不套用，想採用就自己開 grill」，Owner 沒開就沒人記得；improve-codebase-architecture 只讓 Owner 挑一個候選，其他的不留紀錄。
- **趕鴨子上架**：rule-audit 用自己的標準（「猜錯代價高又沒紀錄能定案才問，最多 4 條」）把其餘全部自己改掉，跟 kit 的 Design decision 定義（規則 repo 裡文字就是行為）衝突。
- **過度關照**：outcome-audit 沒有分流，每條建議都問 Owner，連不需要決定的也問。

判斷「這條 agent 自己做、那條給 Owner 決定」的標準，現在只有 `triage.md` 開頭一句「沒有 Design decision 就 Self-applied」，沒寫怎麼判斷、沒把握時怎麼辦；寫得最完整的是 rule-audit 自己的那套，其他 skill 借不到。

## Solution

新增一個詞 **Disposition**（處置）：報告提出的每條 finding 或建議都得到一個結果的決策樹。凡是報告裡帶 finding 或建議的 skill，都以一次 Disposition 結束，結果逐條寫回報告。決策樹依序：

1. 要改的是別的 repo（kit、workbot）→ Issue（給 kit 的就是 Proposal）。
2. 沒有 Design decision，且能在這個 session、這個 repo 完整落地並通過驗證 → Self-applied。
3. 沒有 Design decision，但這裡落不了地 → Issue，標明「沒有要決定的，只差執行」。
4. 其他 → Triage 一題，Owner 給 Apply、Grill、Issue 或 Drop；預設推薦 Issue，Grill 列第二。
5. 最低層級的條目整批問一題：全部 Drop／合成一個 Issue／逐條問。

分流的判斷方法取自 rule-audit，寫成通用版放進 `triage.md`；Design decision 的定義擴充，讓「紀錄已定案的、只是重述工具或其他規則的、只搬移不改意思的」不算決定。這樣 rule-audit 的特例消失，最多問 4 條的上限也取消。

最後只剩四種出口，各有地方接手：Self-applied 已落地；Issue 在 `/next` 的 Issues 組；Grill 產出 spec 交給 `/drain` 與 `/specs-review`；Drop 的理由在報告裡，下一次同一個 skill 讀上一份報告，理由仍成立就不再提。

## User Stories

1. As an Owner, I want every recommendation an audit or probe produces to end with a recorded outcome, so that none fades away unseen.
2. As an Owner, I want recommendations that hold no Design decision and can land in this session to be applied without asking me, so that my decisions stay few and important.
3. As an Owner, I want every Self-applied change listed in the report and the final message, so that I still see each one and can revert it.
4. As an Owner, I want recommendations that hold a Design decision put to me one question each, so that nothing is done before I decided it.
5. As an Owner, I want a recommendation that needs a grill to default to an Issue rather than a grill on the spot, so that one report does not turn into several stacked grills.
6. As an Owner, I want Grill offered as the second choice, so that I can still decide something now when I want to.
7. As an Owner, I want a recommendation with nothing to decide but too big to land now to become an Issue marked as needing only execution, so that it neither costs me a decision nor disappears.
8. As an Owner, I want a recommendation that changes another repo to become an Issue there, so that this session never edits a repo it does not own.
9. As an Owner, I want the lowest-ranked recommendations put to me as one batch, so that a long report does not take five rounds of questions.
10. As an Owner, I want the batch question to offer "ask one by one", so that I can still look at each when I want.
11. As an Owner, I want each skill to keep its own ranking words (confidence high/medium/low, Strong/Worth exploring/Speculative), so that a recommendation reads as before.
12. As an Owner, I want a dropped recommendation's reason written into the committed report, so that the next run does not raise it again while the reason holds.
13. As an Owner, I want the next run of each skill to read the previous report's Drops, so that dropping something is a decision that sticks.
14. As an Owner, I want one criterion for "the agent decides" across technical decisions, Self-applied and every audit, so that the line does not move from skill to skill.
15. As an Owner, I want a change already settled in a commit, spec or ADR to count as no Design decision, so that the agent follows the record instead of asking me again.
16. As an Owner, I want removing text that only restates a tool or another rule, and moving text without changing what it says, to count as no Design decision, so that rule cleanup stays cheap.
17. As an Owner, I want a rule about me that I never asked for, with no record behind it, to come to me instead of being deleted, so that deleting it is my call.
18. As an Owner, I want the agent to choose the smaller change when unsure, so that a wrong guess costs characters, not behaviour.
19. As an Owner, I want rule-audit to follow the shared Disposition with no cap on questions, so that no Design decision is made for me because a cap was reached.
20. As an Owner, I want rule-audit to commit a report and a `metrics.json`, so that its next run compares the rule layer's size and findings with this one.
21. As an Owner, I want outcome-audit to route its recommendations through the same tree instead of asking every one, so that I am asked only what needs me.
22. As an Owner, I want soak-tune and ux-probe to stay unattended, so that a probe still runs overnight without me.
23. As an Owner, I want a probe's report committed with its Disposition pending and listed in `/next`, so that I dispose of it in a later session when I am there.
24. As an Owner, I want picking a pending report in `/next` to run its Disposition in that session, so that the probe's recommendations reach the workflow.
25. As an Owner, I want a probe recommendation that is a complete change to this repo (a single config value) offerable as Apply, so that a clear win needs no grill.
26. As an Owner, I want specs-review to use Disposition too, defaulting to Grill for a Design decision, so that decisions are made before a Batch run.
27. As an Owner, I want an Issue I pick from `/next` to keep its plain Triage, so that Disposition does not loop back onto its own exit.
28. As an Owner, I want every report to carry a 處置 section with each item's outcome (commit hash, Issue URL, spec slug or Drop reason), so that `/next` and the next run read outcomes the same way.
29. As an Owner, I want outcome-audit to find reverted Self-applied commits from any Disposition, so that its rework signals stay complete.
30. As an Owner, I want workbot's curation-audit asked by an Issue to adopt Disposition once this merges, so that it joins the same tree without this repo editing workbot.
31. As an agent running one of these skills, I want the routing method written once in `triage.md`, so that each skill only says where its findings usually fall.

## Implementation Decisions

**Glossary**（`CONTEXT.md`，照 glossary 的慣例用英文）。新增詞條，原文照寫：

```
**Disposition**:
How every finding or recommendation a report puts forward gets an outcome, so none is left to fade, done before it was decided, or grilled when nothing needed deciding. Each goes, in order: to an Issue when it would change another repo; Self-applied when it holds no Design decision and lands complete in this session; to an Issue marked as needing only execution when it holds none but cannot land here; otherwise to a Triage, where the owner gives it Apply, Grill, Issue or Drop. The lowest-ranked items go to the owner as one batch. Every skill whose report carries findings or recommendations ends with one, its outcomes written into that report; an Issue picked from `/next` gets a Triage, not a Disposition.
_Avoid_: routing, sorting, triage (for the whole tree)
```

**Design decision**：在「A change the owner already gave in full (copy, a single value, a Proposal applied as written)」之後補上：

```
…or already settled in a commit, spec or ADR, leaves no decision; nor does removing text that only restates what a tool or another rule already does, or moving text without changing what it says.
```

**Probe report** 的「Never a decision: whatever the owner wants to adopt from it goes through a grill like any other change」改成：以一次 Disposition 結束，在之後 Owner 在場的 session 做。**Triage** 和 **Self-applied** 各補一句，說明自己是 Disposition 的兩個分支。**Rule audit** 和 **Outcome audit** 的結尾描述改成以 Disposition 結束。不為產出報告的 skill 取總稱。

**`triage.md`**：在 Self-applied 和 Triage 之前新增一節，寫上面的決策樹，以及從 rule-audit 第 5 節通用化的分流方法：照定案的 commit、spec 或 ADR；只是重述工具或另一條規則的文字不算決定；在做多與做少之間沒把握就做少；Owner 用 revert 推翻 Self-applied。判斷標準是擴充後的 Design decision，加上「能在這個 session、這個 repo 完整落地並通過驗證」。這一節也寫：

- 最低層級的整批規則：一個 `AskUserQuestion` 問題，選項為「全部 Drop」「合成一個 Issue」「逐條問」；
- 有 Design decision 時的預設推薦：Issue，Grill 第二；skill 可以改預設（specs-review：Grill）；
- 每份報告都有的「處置」一節：每條一行，寫它的結果（Self-applied 或 Apply 的 commit 短 hash、Issue 編號和 URL、spec slug、Drop 理由）；在 Disposition 之前就 commit 的報告，這一節只有一行 `待處置`；
- 下次執行讀上一份報告的「處置」，理由仍成立的 Drop 不再提。

**Self-applied 的 commit 動詞**：每個 Disposition 的 Self-applied commit 用一個和 Apply 不同的動詞，讓 outcome-audit 的「Reverted Self-applied」能用前綴加動詞找到；rule-audit 維持 `delete:`、`trim:`、`keep:`。其他的動詞由 plan 決定，並同步更新 `workflow.md` **Commits** 和 outcome-audit 第 3 節。

**outcome-audit**：第 7 節改成 Disposition；Triage 的裁決維持 Apply、Issue、Drop（新 skill：只有 Issue 或 Drop；第三方 skill 的移除：給 kit 的 Issue 或 Drop）。「建議與裁決」一節改名為「處置」。層級由 plan 從 audit 已有的資料挑一個（例如一個訊號牽涉幾個 feature）。

**rule-audit**：第 5、6 節改用共用的 Disposition，拿掉它自己的標準和最多 4 條的上限。四類 finding 的對應：D（重述工具或規則）和不改寫的 A 不算決定；B 有紀錄能定案保留哪一份時不算決定，否則走 Triage；找不到來源的 C 走 Triage，不再直接刪除。它改為在 `.scratch/rule-audit-<YYYY-MM-DD>/` commit `report.md`（表格、每列的處置、「看起來不對但保留」清單）和 `metrics.json`（規則層總字數、各類 finding 數、Self-applied 和 Triage 的數量），並跟上一份比較。報告的 commit 是 `[rule-audit] report: ...`；Drift hook 判斷上次 Rule audit 的日期時，除了現有三個動詞也認 `report:`，測試涵蓋這個新動詞。

**soak-tune、ux-probe、`unattended-run.md`**：無人值守的執行到報告為止都不變。報告的「建議」拿掉「never apply one … goes through a grill」，報告 commit 時「處置」寫 `待處置`。Disposition 在 Owner 從 `/next` 挑這份報告時才做：Self-applied 在那時做（probe 原本的同意從來不包含改專案），Triage 的裁決為 Apply、Issue、Drop（Grill 和其他地方一樣列第二）。填好的「處置」commit 為 `[<slug>] disposition: ...`。結尾訊息的下一步改成指向這件事。

**specs-review**：第 3、4 節改成 Disposition，有 Design decision 時預設推薦 Grill，讓決定在 Batch run 之前做完。它在 `/drain` 裡作為 Join check 的用法不變（沒有 Owner 在場：任何有 Design decision 的 finding 都讓 spec 留在 run 外）。

**`workflow.md` Continue**：新增一組 **Awaiting disposition**：`main` 上「處置」寫 `待處置` 的報告，每份一行，寫 slug、日期和建議條數。挑一份就做它的 Disposition。Probing 組不變。

**workbot**：這份 spec merge 之後，執行的 session 透過 `send-issue` 起草一個給 `2ENTER/workbot` 的 Issue，請 curation-audit 以 Disposition 結束（指向 `~/.claude/kit/skills/triage.md`），Owner 看過全文才送出。它的 prompt 改動走 grill → spec 是 workbot 自己的決定，Issue 交給它決定。

## Testing Decisions

- `project.md` 的驗證命令；`tests/drift.test.cjs` 新增一個案例：只有 `[rule-audit] report:` commit 時，也能判斷上次 audit 的日期。
- 每個改動的 skill 都在 scratchpad 下的拋棄式 repo 手動跑一次，保留輸出作為證據：rule-audit 用四類都有的種子 finding（D Self-applied、有紀錄定案的 B Self-applied、沒定案的 B 和找不到來源的 C 走 Triage、一批低層級）；outcome-audit 用有種子重改的 repo，「處置」裡要有 Self-applied、Triage 和 Issue 三種；一份 probe 報告帶 `待處置` commit，再在第二個 session 從 `/next` 挑出來處置；specs-review 每種 finding 各一條。
- 好的測試檢查 Owner 看到什麼、落地了什麼（問了哪些題、哪些 commit、「處置」的每行、`/next` 的分組），不檢查 skill 文字的措辭。

## Out of Scope

- 包住 improve-codebase-architecture 的 `arch-audit`：它自己的 spec，`After: disposition`。
- 直接修改 workbot 的 curation-audit：只發 Issue。
- 把 Triage 改名，或為產出報告的 skill 取總稱。
- probe 的 `metrics.json` 比較：每次的主題和參數都不同。
- `/drain` 裡的 Join check：那裡沒有 Owner 在場。

## Further Notes

- 在寫這份 spec 的 session 的 grill（Q1–Q21）中定案：用 Disposition 而不是擴大 Triage，所以沒有既有的詞要改名；有 Design decision 時預設 Issue，因為報告 session 的長度要有上限；probe 的 Disposition 放到之後的 session，所以 probe 仍然無人值守。
- 寫這份 spec 時，另一個 session 正在 `main` 上做 `[rule-audit] trim:` commit（例如 `a56fd36`，改到 `unattended-run.md`）。plan 要讀當下的檔案，不要照這份 spec 對檔案的描述。
