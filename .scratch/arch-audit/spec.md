Status: ready-for-agent
Merge: ask
Plan: no
Execute: inline
After: disposition

# arch-audit

## Problem Statement

Owner 用第三方的 `/improve-codebase-architecture` 找 deepening 機會：它探索 codebase，把候選畫成 temp 裡的 HTML report，然後讓 Owner 挑一個進 grill。其他候選不留任何紀錄，下次跑又會重新提一遍；挑中的那個 grill 完也沒寫怎麼落地。這個 skill 是 mattpocock 的，靠 `setup.sh` 的 `KEEP` 安裝和更新，kit 直接改它，下次更新就會被覆蓋。

## Solution

新增 kit skill `/arch-audit`，像 `cr`、`gwd` 一樣包住 improve-codebase-architecture：照原 skill 的 Explore 和 HTML report 兩步做，把它最後的「挑一個 → grill」換成對每個候選做一次 **Disposition**（`CONTEXT.md`、`triage.md`），結果寫進 commit 的報告，下一次讀上一份。上游的更新照樣流進來。

## User Stories

1. As an Owner, I want every architecture candidate to get an outcome, so that the ones I did not pick are not lost.
2. As an Owner, I want to keep the visual HTML report, so that I can still read candidates the way upstream draws them.
3. As an Owner, I want a committed report with each candidate and its 處置, so that the next run knows what I already decided.
4. As an Owner, I want the next run not to re-suggest a candidate I dropped while the reason holds, so that dropping sticks.
5. As an Owner, I want candidates to default to an Issue, Grill second, so that one review does not become several grills in a row.
6. As an Owner, I want Speculative candidates batched into one question, so that a long list costs me one question.
7. As an Owner, I want upstream fixes to the skill to keep reaching me, so that the wrapper does not freeze an old copy.
8. As an Owner, I want a running arch-audit listed in `/next` as probing, so that a second session does not start another.
9. As an Owner, I want a load-bearing Drop still offered as an ADR, as upstream does, so that future reviews see it too.

## Implementation Decisions

- kit 新增 skill `arch-audit`，`disable-model-invocation: true`。它讀 `~/.claude/skills/improve-codebase-architecture/SKILL.md`，照原文做 Explore 和 HTML report（原 skill 說「在旁邊」的檔案在該 skill 的目錄裡），只改四處：HTML 的文字用繁體中文（`/codebase-design` 的詞彙、`CONTEXT.md` 的詞、檔案路徑和強度 badge 維持英文；Owner 在執行時定的）；探索前先讀上一個 `[arch-audit] report:` commit 的報告，把 Drop 的候選和理由交給探索的 subagent；不問要探索哪一個、也不跑它的 grilling loop，改成每個候選都走 Disposition；結果是一份 commit 的報告。
- 每個候選都算有 Design decision：上游 skill 本身就是在 grill 裡和 Owner 一起決定 deepened module 的 interface，而 seam 放在哪裡會改變之後每次改動的成本。Triage 的裁決是 Grill、Issue、Drop（不給 Apply：deepening 從來不是一個回答就能定案）；推薦 Issue，Grill 第二。層級用上游的 badge，Speculative 是整批處理的最低層級。屬於別的 repo 的候選開那個 repo 的 Issue。
- 選 Grill 時，跑上游 skill 對那個候選的 grilling loop（domain-modeling 隨時更新、有分量的否決提議寫 ADR），照 `workflow.md` 以 spec 結束。
- Claim 和報告比照 outcome-audit：開始時在 `main` 的 checkout 建 `.scratch/arch-audit-<YYYY-MM-DD>/` 作為 Claim（`workflow.md` Continue 的 Probing 組在 outcome-audit 旁邊列出它）；`report.md` 用繁體中文，寫候選（檔案、問題、解法、強度、HTML 的路徑）和「處置」；以 `[arch-audit] report: <date>, <n> candidates` commit 到 `main`。HTML 留在 temp 目錄。
- `setup.sh` 對 `KEEP` 的註解，在幾個 alias 旁邊加上 `arch-audit`：拿掉 improve-codebase-architecture 會讓它壞掉。

## Testing Decisions

- `project.md` 的驗證命令。
- 在 scratchpad 下的拋棄式 repo，用一個有明顯 shallow module 的小 codebase 跑 `/arch-audit`：HTML 會打開，每個候選都照 Disposition 列出並詢問，報告帶「處置」commit；Drop 一個之後再跑一次，確認那個候選不會再被提。

## Out of Scope

- 修改 improve-codebase-architecture 本身，或直接呼叫 `/improve-codebase-architecture` 時的行為。
- 為 `/arch-audit` 加短別名。

## Further Notes

- 在寫 `disposition` spec 的那場 grill（Q6、Q10）定案：用包裝，而不是 fork 或在 `workflow.md` 加規則，因為上游更新會持續流進來，kit 也已經有包第三方 skill 的先例。
