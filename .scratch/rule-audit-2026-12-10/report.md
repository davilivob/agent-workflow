# Rule audit 2026-12-10

規則層：35 個檔案，稽核前 207,889 字元，稽核後 207,887 字元。起點 commit `d3666b2`。

種類：A 放錯地方；B 同一件事寫在兩處且互相矛盾或會默默過期；C 沒人要求卻替 owner 加工作的規則；D 重述 Guard、Drift hook、skill 或其他 kit 規則。

## 表格

| 種類 | 位置 | 字元 | 該去哪 | 為什麼 | 會弄斷指標嗎 | 標記 |
| --- | --- | ---: | --- | --- | --- | --- |
| B | `global.md` 的 `ask` 條結尾：「…and when the session opens with a Drift report of a branch ahead.」 | 約 50 | 留在原處，`a branch` 改成 `` `main` `` | 同檔寫「only `main`: never another branch」；Drift hook 也回報目前所在的非 `main` 分支領先，照字面會去推它 | 不會，規則層只有 `global.md` 用這個說法 | trim：`d85d127` 已把 hook 的文字定為「push `main` now if it is ahead」 |

## 處置

- `global.md` 的 `ask` 條「a branch ahead」：Self-applied，`3dee74b`。

## Looks wrong, stays

- `skills/outcome-audit/SKILL.md` **Reverted Self-applied** 的舊格式條款「from before `self-applied:` existed, a `[specs-review]` commit other than `reviewed:`」：界線已用文字寫明（`self-applied:` 出現於 `4740368`，2026-11-30），不會算到之後的 Grill commit。
- `global.md`「When it reports a branch ahead, push it as the Push policy says (above)」：把決定交回 Push policy；`owner` 政策下 hook 要交出每個領先分支的 push 指令，「a branch」在此是對的。
- `CONTEXT.md` 的長條目（Batch run、Specs review、Outcome audit、Disposition、Design decision）：寫到行為，但與各 skill 一致，`13a5502` 已刪過規則副本。
- Design decision「不算決定」的說法在 `CONTEXT.md`、`templates/workflow.md`、`skills/triage.md` 三處：同一條硬規則在不同層級。
- `docs/adr/0001-requests-are-github-issues.md` 的舊名稱（Request、`/send-request`）：該檔寫明保留原文。
- `skills/send-issue/SKILL.md` 自己定義 Issue 與 Proposal：帶「on purpose」（`f46fe71`）。
- `docs/agents/project.md`「Every change is made in a worktree」比 `workflow.md` **Commits** 嚴：帶「on purpose」。
- 「change both together」成對註記（rule-audit、outcome-audit、unattended-run 對 `hooks/drift.cjs`）：核對一致，是貼著資料的操作規則。
- `global.md` 的 Drift 處理、`workflow.md` 的 brainstorming 禁令與不得編輯 kit：hook 也做，但 hook 自稱後援，規則是來源。
- `skills/sync-workflow/SKILL.md` 的「Request watch」清理段：給尚未同步的舊 repo 的遷移文字。
- `skills/triage.md` 點名 `workbot`：出自 `.scratch/disposition/spec.md`。
- `CONTEXT.md` 的 Proposal「tried first」比 `workflow.md` 窄：措辭差異，不改變任何動作。

## 與上次比較

沒有先前的 `[rule-audit] report:` commit（之前的 `[rule-audit] trim:`、`keep:` commit 早於報告的規定），無可比較。

## 沒查的

- C 的來源只追了交工作給 owner 的規則，沒有逐條追 `global.md` 的每條規則。
- `CONTEXT.md` 條目只比對是否與 skill 矛盾，沒有逐句審長度。
- 沒有實際執行任何 skill。
