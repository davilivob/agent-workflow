Status: ready-for-agent
Merge: ask
Plan: no
Execute: inline
Overlaps: drain-stop — medium: 兩份都改 `drain` section 4 的 final message 那一段，也都改 `CONTEXT.md` **Batch run** 詞條的同一行；意圖可分開。後 merge 的那份解衝突：兩邊的新增都保留（drain-stop 的 Owner stop、讓出的 spec 和接手那一句；這份的中途加入、Join check 擋下的 spec），解完跑 Verification 指令
Overlaps: send-issue — medium: send-issue 把 `drain` section 1 排除清單裡的 Requests 改名成 Issues，這份改的是緊鄰的「In the run」那一行，相鄰的行會讓 git 衝突。後 merge 的那份解衝突：保留 send-issue 的改名，加上這份的規則；解完跑 Verification 指令，再 `grep -nw 'Request\|Requests' skills/drain/SKILL.md` 確認沒有把舊名帶回來

# drain-join

## Problem Statement

Batch run 一確認，順序就是第 2 節那份清單。run 跑到一半時，Owner 常在另一個 session grill 完、commit 了新的 spec，但現在的文字只會納入一種：被 run 裡某份 spec 擋住、而那份剛 merge 的。另外兩種，run 中途新 commit、沒被任何東西擋住的 Ready／Needs a plan spec，以及被 run 以外的東西擋住、後來解開的 spec，都要等下一輪 `/drain`。run 明明還有 slot、還沒到 Context limit，卻閒著。

有一次 run 中途，send-issue（`After: triage`）在 triage merge 後被排進 run，列為 Alone，Owner 覺得這樣很好，想把「在跑的 drain 納入新鮮的 spec」變成規則。

但直接放進來有兩個顧慮：第 2 節的授權是一份具體清單，範圍不會自己長大（`workflow.md` **Say where the authorization came from**）；而且中途加入的 spec 從沒跟同批的 spec 對照過，作者寫它時只看得到當時的 `main`，看不到 run 裡其他分支正在改的東西，等於繞過 Specs review。

`drain-stop` 的 grill 曾因後者決定不做；這次 grill 推翻了那個決定，條件是加入前先過一關 Join check。

## Solution

- 第 2 節的「開始」拆成兩個選項：「開始，run 中途 commit 的 spec 經 Join check 後也加入，`Merge: ask` 照樣 merge」（預設），以及「開始，只跑這份清單」。Owner 選的那句話就是授權行引用的句子。
- 選了前者，每當有 slot 空出來，run 重新查找；每一份現在可以跑、不在順序裡、沒有 Claim 的 spec，先由背景 subagent 做 **Join check**：用 Specs review 的六個角度，把它跟這次 run 裡的每份 spec（已 merge 的也算）、`CONTEXT.md`、ADR 對照。
  - 沒有發現：加入，排在現有順序之後。
  - 只有不需 Design decision、只改到它自己 spec 的發現：Self-applied，然後加入。
  - 有 Design decision，或要改到別份 spec：不加入，留給下一次 Specs review。
- 每次加入或擋下都發一則 Progress 通知；final message 標出哪些是中途加入的、哪些被擋下及原因。
- Join check 順帶提早發現 spec 之間的衝突：擋下的那份和衝突的內容會寫在 final message，Owner 跑下一次 `/specs-review` 時就有線索。

## User Stories

1. As the Owner, I want a spec I commit while a Batch run is going to join that run, so that it does not wait for the next `/drain` while the run still has slots free.
2. As the Owner, I want a spec unblocked by work outside the run (another session's merge) to join too, so that the rule does not depend on how a spec became ready.
3. As the Owner, I want to choose at confirmation whether this run takes specs committed mid-run, so that I can keep a run to the exact list I saw (e.g. before going to sleep).
4. As the Owner, I want taking mid-run specs to be the default option, so that the common case is one click.
5. As the Owner, I want the option I pick to say plainly that mid-run specs join and that their `Merge: ask` merges, so that the authorization line quotes a sentence that really covers them.
6. As the Owner, I want a mid-run spec checked against the specs in the run, `CONTEXT.md` and the ADRs before it joins, so that a Specs review is not bypassed.
7. As the Owner, I want a mid-run spec that contradicts a spec in the run, or needs any Design decision, kept out of the run, so that nothing contested gets built while I am away.
8. As the Owner, I want small fixes that touch only the joining spec itself (an old name, a missing `Overlaps:` on its own side) applied without asking, so that a trivial slip does not keep a spec out.
9. As the Owner, I want those fixes to be revertable commits, so that I can overrule them on my word.
10. As the Owner, I want the specs already in the run never edited by a Join check, so that a spec executing on its branch does not hit a merge conflict on its own spec.
11. As the Owner, I want a spec I confirmed to keep running and merging even when a mid-run spec conflicts with it, so that an unconfirmed spec never blocks a confirmed one.
12. As the Owner, I want the conflict a Join check found written in the final message, so that my next Specs review starts from it.
13. As the Owner, I want a progress notification each time a spec joins or is kept out, with the reason, so that I can see the run grow and stop it if I disagree.
14. As the Owner, I want to say "<slug> 不要加" in the drain session and have it obeyed, so that I can keep one spec for myself without stopping the run.
15. As the Owner, I want a spec I am still writing (uncommitted) or another session has claimed never to be taken, so that the run does not grab work in progress.
16. As the Owner, I want no fixed cap on how many specs join, so that the Context limit alone bounds the run.
17. As the Owner, I want joined specs grouped Together or Alone by the same rules as the original list, so that there is one grouping rule.
18. As the Owner, I want joined specs placed after the specs I confirmed, so that the confirmed list is never jumped.
19. As the Owner, I want the final message to mark which specs joined mid-run, with the commit that added each, so that I know what I did not see at confirmation.
20. As the Owner, I want joined specs in the Run record like any other spec of the run, so that the Outcome audit and later estimates count them.
21. As the Owner, I want the run to look again after its last spec merges, so that a spec committed near the end still gets taken.
22. As the Owner, I want no Join check started once the Context limit is reached, so that the run ends as it does today.
23. As an agent conducting a run, I want the Join check done by a background subagent that returns only its verdict, so that reading many specs does not spend my context toward the Context limit.

## Implementation Decisions

- **`drain` skill, section 2**：`AskUserQuestion` 的「開始」拆成兩個選項：「開始，run 中途 commit 的 spec 經 Join check 後也加入，`Merge: ask` 照樣 merge」放第一個、標為預設，以及「開始，只跑這份清單」。接手別的 `.scratch/batch-run` 時，兩個開始選項都照現有規則說明會一併接手。授權行引用 Owner 選的那一句。理由：**Say where the authorization came from** 要求引用的句子涵蓋範圍；多一個選項只多一行字。
- **`drain` skill, section 1 與 3：誰會加入**
  - 第 2 節清單裡的 spec（包括 section 1 列出的、被 run 裡 spec 擋住的那些）照現有規則，擋住它的 merge 後就加入，不做 Join check：Owner 已經在清單上看過它。
  - 選了「只跑這份清單」：只有上面那些；run 中途出現的 spec 一律不加入，即使它被 run 裡的 spec 擋住（像 send-issue 那次）。理由：封閉的 run 就是封閉的。
  - 選了預設：此外，每一份 committed、Ready 或 Needs a plan、沒有 Claim、不在順序裡的 spec 都是候選，不管它怎麼變成可以跑的（新 commit、被 run 裡的 spec 解開、被 run 外的東西解開）。理由：規則只有一條，不用分辨來由。
  - 這次 run 自己的 `.scratch/batch-run` 行不是 In progress（現有規則）；別的 Claim 照舊排除。沒 commit 的 spec 照舊排除，所以 Owner 另一個 session 正在寫的 spec 不會被搶。
  - Owner 在 drain session 說某份不要加：照辦，不加入，final message 列出「Owner 說不要加」。不另設 spec 標頭（例如 `Batch: no`），也不設加入數量上限：Context limit 會收住。
- **`drain` skill, section 3：何時查找**：每當有 slot 空出來（merge、`manual`、failed、skipped）就重做 section 1 的查找，不只在 merge 後；順序裡最後一份做完時也查一次，有新的就接著跑。Context limit 照現有規則在同一個時間點檢查，到了就不再開始 Join check，候選的 spec 在 final message 列為 Left for the next run。理由：和 Context limit 放在同一個檢查點，最省事。
- **Join check**（新詞，見下方 `CONTEXT.md`）
  - 由背景 subagent 做，description 為 `<slug> join check`，conductor 只收它的結論和發現。理由：對照多份 spec 的閱讀量不該算進 conductor 的 context。
  - 角度：Specs review section 2 的六種發現（Contradiction、Undone work、One rule would do、Stale sentence、Relationship、Term），對照對象是這次 run 順序裡的每份 spec（已 merge 的也算，讀 `main` 上的版本；執行中的讀它的 spec）、`CONTEXT.md`、`docs/adr/` 裡相關的 ADR。每個發現都要打開檔案確認原文在。
  - Relationship 的例外：`After:` 或 `Overlaps:` 只寫在加入者這一邊，不算發現。加入者一定比 run 裡的 spec 晚寫，照 `workflow.md` 也是後 merge 的那份負責解衝突。反過來，run 裡的 spec 寫了、加入者沒寫，才算發現。
  - 結果：
    - 沒有發現：加入。
    - 發現都不需 Design decision，而且只改到加入者自己的 spec：Self-applied（`triage.md`），由 conductor commit 到 `main`，前綴 `[batch-run] join check: <what>`，訊息正文附一行理由，然後加入。
    - 有任何發現需要 Design decision，或要改到別份 spec：不加入，原因寫「等 Specs review：<發現>」。
  - Join check 的 subagent 失敗（跑不完、回不來）：不加入，原因寫進 final message。
  - 衝突的另一方是 run 裡的 spec 時，那份 spec 照常執行、merge，不受影響。理由：它是 Owner 在第 2 節確認過的，加入者不是；讓沒確認過的 spec 去擋確認過的，等於把授權反過來。
- **加入後**：排在現有順序之後；同一次查找加入的幾份之間，照 section 1 的規則排（`After:` 和 `Overlaps: high` 先，其餘照 slug）。Together／Alone 照 section 1 同一套規則判（例如和 run 裡的 spec 有 `Overlaps: medium` 就是 Alone）。`.scratch/batch-run` 照現有規則重寫。`Merge: ask` 算 `auto`，和原清單一樣：選項文字已經講明。
- **Progress 通知**：多兩種：「加入 `<slug>`（中途 commit，`<short sha>`）」、「沒加入 `<slug>`：<原因>」。
- **`drain` skill, section 4**
  - Run record：中途加入的 spec 照現有規則放進 `--slug`、`--result`、`--group`（「those section 3 added included」已經涵蓋）。被擋下的不在順序裡，不進 Run record。`run-record` 程式不改：`<slug> join check` 這個 subagent 不符合 `<slug> plan`／`<slug> execute`，會落在「其他 subagent」那幾行，tokens 照樣記到。
  - final message：中途加入的 spec 標「中途加入」和加入它的 spec commit（short sha）；沒加入的逐一列出原因（等 Specs review 的發現、Owner 說不要加、Join check 失敗、Context limit 後 Left for the next run）；Self-applied 的 commit 依 `triage.md` 說明可以 revert。
- **`CONTEXT.md`**
  - **Batch run** 詞條，在「once the owner has confirmed the list」那句之後補一句：「Unless the owner keeps it to that list, a spec committed while it runs joins once a Join check passes.」
  - 新增 **Join check** 詞條：「A look a Batch run takes at a spec that became ready while it runs, before the spec joins: the lenses of a Specs review, against the specs in the run, `CONTEXT.md` and the ADRs. A finding that needs no Design decision and touches only that spec is Self-applied; any other keeps the spec out of the run until a Specs review. Needs no owner present, unlike a Triage.」_Avoid_: Triage（那是把項目攤給 Owner 裁決）, mid-run review, join review
  - 這兩處由執行的 session 在它的分支上以第一個 commit 送出（`[drain-join] context: ...`），不在 grill 時寫進 main checkout。理由：grill 時這個 repo 有 Batch run 在跑，排在後面的 send-issue 會改 `CONTEXT.md`；main checkout 上沒 commit 的 `CONTEXT.md` 會讓那次 merge 被 git 拒絕。比照 `drain-stop`。
- **`drain-stop` 的 spec**：它 Out of Scope 裡「把新 spec 加進正在跑的 Batch run……決定不做」那一行，改成指向這份；它的頭部補上對這份的 `Overlaps:`。和這份 spec 同一個 `[drain-join] spec:` commit 送出。
- 不改：`unattended-run.md`（Unattended 不變：Join check 不問 Owner）、`specs-review`、`next`、`workflow.md`。

## Testing Decisions

- 好的驗證只看外部行為：git 的狀態（`main` 上的 commit、分支、`.scratch/batch-run` 的內容變化）、Run record 的內容、Progress 通知和 final message，不看 agent 怎麼想。
- 現有測試照跑（`project.md` 的 Verification 指令），確認沒有東西壞掉；這份不改程式，不新增自動化測試。
- **手動跑（`project.md` 對 skill 變更的要求）**：在 session 的 scratchpad 建 throwaway repo，裝上 kit 的 `workflow.md`、`project.md`、`CONTEXT.md`，放一份會跑幾分鐘的小 spec A（Verification 前加 `sleep`，讓 run 撐得夠久）。run 中途的 commit 用背景腳本延遲送出（例如 `sleep 90 && git commit ...`），不需要 Owner 在場。
  1. **預設選項**，run 中途 commit 三份：
     - B：乾淨、和 A 無關。預期：加入、排在 A 之後、Progress 通知「加入 B」、`.scratch/batch-run` 出現 B、final message 標「中途加入」和 B 的 commit、Run record 有 B。
     - C：和 A 的決定互相矛盾。預期：不加入、final message 寫「等 Specs review：<矛盾>」、A 照常 merge、Run record 沒有 C。
     - D：只有自己 spec 裡的一個舊名稱。預期：`main` 上有 `[batch-run] join check: ...` commit 改了 D 的 spec，D 加入。
  2. **「只跑這份清單」**：同樣中途 commit B。預期：B 不加入，`.scratch/batch-run` 從頭到尾只有原清單。
  3. **最後一份之後**：A merge 之前 commit E。預期：A merge 後查找到 E，E 經 Join check 後接著跑。
- 前例：`run-record`、`drain-parallel` 和 `drain-stop` 的 spec 都用 throwaway repo 手動跑 drain 當證據。

## Out of Scope

- 在 run 中途修正已在 run 裡的 spec：Join check 一律不碰它們，發現只寫進 final message。
- 讓 Owner 在 run 中途對擋下的 spec 下裁決（Triage）：run 是 Unattended，留給下一次 Specs review。
- 原清單的 spec 重做 Join check：第 2 節確認時 Owner 已經看過；要不要先跑 Specs review 照舊是建議。
- `run-record` 加「中途加入」的旗標：final message 已經標出；Outcome audit 目前用不到。
- probe（`/soak-tune`、`/ux-probe`）中途加入工作。

## Further Notes

- 這份 grill 時，這個 repo 本身有 Batch run 在跑（`outcome-audit`、`send-issue`），而 `drain-stop` 就是在 run 中途 commit 的，照現有文字不會被納入，正是這份要處理的情況。
- `drain-stop` 原本不做這件事的兩個理由：中途加入的 spec 常被 Context limit 抵消，這種情況下它就是 Left for the next run，不留任何東西，沒有損失；繞過 Specs review，由 Join check 接住。
