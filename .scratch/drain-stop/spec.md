Status: ready-for-agent
Merge: ask
Plan: no
Execute: inline
Overlaps: drain-join — medium: 兩份都改 `drain` section 4 的 final message 那一段，也都改 `CONTEXT.md` **Batch run** 詞條的同一行；後 merge 的那份兩邊的新增都保留，解完跑 Verification 指令

# drain-stop

## Problem Statement

Batch run 一確認就無人值守，到最後一則訊息前都不問也不等 Owner。可是 Owner 常在 drain 跑的時候突然急著要做別的事，最常見的是在 Entropy：開 Editor 或戴頭盔看、試、示範；其次是要改 Unity 專案的小修。Entropy 碰 Unity 的 spec 都是 `Worktree: no`，drain 跑到它們時占住 main checkout（分支被切走、檔案改到一半）和 Unity 的 project lock，Owner 沒有第二個地方可以做。

現在 Owner 能做的，只有在 drain session 打字叫它停，agent 只能臨場發揮：main checkout 可能停在半改的分支上、`.scratch/batch-run` 沒人刪、Run record 沒寫、已 merge 的東西沒推、跑到一半的 Unity batchmode 被硬砍而留下 `UnityLockfile`。之後要接著跑，也沒有一句話可以照著打。

## Solution

給 Batch run 一條標準的「停下」路，沿用 Context limit 已經走通的收尾：

- Owner 在 drain session 裡明確要它停下或讓出 main checkout，run 就不再開新 spec。
- **占著 main checkout 的那一份**（`Worktree: no`，或 repo 本身 `Worktree: no`）立刻讓出：它的 subagent 收尾、進度 commit 在它自己的分支上、main checkout 切回 `main`，這份留在分支上等下一輪。
- **worktree 裡的 spec** 沒擋到 Owner，照常做完、驗證、merge。
- 然後照常進 section 4：刪 `.scratch/batch-run`、寫 Run record、照 section 2 的選擇推送、final message 給出接手那份的那一句。

## User Stories

1. As the Owner, I want to tell a running Batch run to stop in plain words, so that I don't have to remember a magic phrase.
2. As the Owner, I want the run to start no new spec once I say stop, so that nothing new grabs the checkout I need.
3. As the Owner, I want the spec holding the main checkout to give it back right away, so that I can open the Editor or make an urgent fix without waiting for a whole Unity spec to finish.
4. As the Owner, I want the main checkout back on `main` and clean after the stop, so that I can start working in it at once.
5. As the Owner, I want the yielded spec's half-done work committed on its own branch, so that nothing is lost.
6. As the Owner, I want specs running in worktrees to finish and merge as usual, so that a stop costs only what was actually in my way.
7. As the Owner, I want a command that is running when I say stop (a verification, a Unity batchmode) to run to its end, so that no lock file is left behind and the project still opens.
8. As the Owner, I want the subagent of the yielded spec asked to wrap up rather than killed, so that it commits a coherent state.
9. As the Owner, I want the run to push what was merged as I chose when I confirmed it, so that a stop does not leave merged work sitting unpushed.
10. As the Owner, I want to change the push in the same sentence as the stop ("停，不要推"), so that I keep control without a second message.
11. As the Owner, I want a Run record written for a stopped run, with the yielded spec marked `stopped: owner`, so that the Outcome audit and later estimates see what happened.
12. As the Owner, I want the final message to hand me the exact sentence to resume (`/drain，接手 <slug>`), so that picking the run back up is one paste.
13. As the Owner, I want the yielded spec to carry no failure line, so that it is not mistaken for a failed spec.
14. As the Owner, I want the yielded spec's branch to show as In progress in `/next` and in the next `/drain`, so that no other session grabs it.
15. As the Owner, I want a message to the drain that is not a stop (a question about progress, a remark) to be answered while the run goes on, so that talking to it does not interrupt it.
16. As the Owner, I want the run to never ask me "do you mean stop?", so that it stays Unattended unless I clearly stop it.
17. As the Owner, I want `main` broken to still win over a stop, so that a broken `main` is never pushed because I happened to say stop.
18. As an agent conducting a later `/drain`, I want the yielded spec to continue from its branch's commits, so that I resume rather than redo.

## Implementation Decisions

- **`drain` skill, section 3：新增一段 Owner stop**，和 Context limit 並列。
  - 觸發：Owner 在這個 session 裡的話明確要 run 停下或讓出 main checkout。看意思，不設口令。其他話照常回答、run 繼續，不反問；`drain-join` 的「<slug> 不要加」不是停，照它的規則辦。理由：Owner 正在打字，不需要再設一道關卡；但只要不是明確的停，就不該打斷 run（Unattended 不變）。
  - 不再開新 spec，也不再開始 Join check、不再加入 spec（`drain-join`）：還沒開始的 spec 和 Join check 的候選都是 **Left for the next run**，和 Context limit 一樣不算失敗、不跳過任何東西、不留任何行。
  - 占著 main checkout 的 spec（只會有一份，`Worktree: no` 的 repo 就是唯一那一份）：對它的 subagent 送訊息要它收尾，不硬砍：跑完目前那一個指令、把進度 commit 在分支上（`[<slug>] wip: stopped by owner`）、交回。conductor 自己正在跑的 Verification 也跑完才收。之後 conductor 確認 main checkout 乾淨，再切回 `main`。理由：硬砍會留下 lock（Entropy 的 `UnityLockfile` 就是一例），也可能 commit 不連貫的狀態。
  - 讓出的 spec 不加 `## Comments` 行，`Status` 不動（如果分支上已經是 `done`，就跟 failed 一樣改回來）。理由：它不是失敗；分支本身就是 Claim，下一輪 `/drain` 在 section 2 可以點名接手、沿分支繼續。
  - worktree 裡的 spec：照常做完、驗證、merge。
  - 優先順序：`main` broken 仍然優先，照它的規則（不再 merge、不推）。Context limit 和 Owner stop 同時成立時，走 Owner stop（它多了「讓出 main checkout」這一步）。
- **`drain` skill, section 4**：
  - Run record 的 `--result` 多一個值：`stopped: owner`，給讓出的那份。`run-record` 的結果本來就是自由文字，不改程式。
  - final message：讓出的 spec 要列出它停在哪個分支，並給接手那一句 `/drain，接手 <slug>`。
  - 推送照 section 2 選的方式，除非 Owner 在停下的那句話裡另外說了。理由：已經 merge 的東西照當初約定推；停只是不再開新 spec。
  - 通知（PushNotification）照 **End** 規則發，內容加上「Owner stop」和讓出的 slug。
- **`CONTEXT.md`，Batch run 詞條**，在「It asks nothing more until the end: a spec it cannot finish stays on its branch while the rest go on.」後面加一句：「The owner can stop it from its session: it starts nothing more, the spec holding the main checkout yields it and waits on its branch for the next run, and the rest finish.」
  - 這句由執行的 session 在它的分支上以第一個 commit 送出（`[drain-stop] context: ...`），不在 grill 時寫進 main checkout。理由：這份 grill 時，這個 repo 的 Batch run 正在跑，排在後面的 send-issue 會改 `CONTEXT.md`；main checkout 上沒 commit 的 `CONTEXT.md` 會讓那次 merge 被 git 拒絕、spec 被判 failed。比照 send-issue 的做法。
- `unattended-run.md` 不改：probe 有自己的 Stop，這次只管 drain。

## Testing Decisions

- 好的驗證只看外部行為：git 的狀態（分支、commit、main checkout 的 HEAD 與 `git status`）、檔案（`.scratch/batch-run` 在不在、Run record 的內容）和 final message，不看 agent 怎麼想。
- 現有測試照跑（`project.md` 的 Verification 指令），確認沒有東西壞掉；這份不改程式，所以不新增自動化測試。
- **手動跑（`project.md` 對 skill 變更的要求）**，在 session 的 scratchpad 建一個 throwaway repo，裝上 kit 的 `workflow.md`、`project.md`，以及兩三份小 spec。不需要 Owner 在場：扮演 conductor 的 subagent 照劇本，在指定時點收到 Owner 的話（「停」、進度問句），當作 Owner 在 drain session 裡打的，和 `drain-join` 的背景腳本、過去的 Manual run 同一個做法。理由：Batch run 無人值守，execute subagent 不能等 Owner 打字（Specs review 時 Owner 決定）：
  1. **`Worktree: no` 情境**：一份 spec 的 Verification 刻意慢一點（例如前面加 `sleep 60`）。劇本在它驗證時送出「停」。預期：驗證跑完才收；分支上有 `[<slug>] wip: stopped by owner`（若當下有未 commit 的修改）；main checkout 在 `main` 而且乾淨；`.scratch/batch-run` 不見了；Run record 寫著那份 `stopped: owner`、沒開始的 `Left for the next run`；spec 沒有 `Batch run failed` 行；final message 有 `/drain，接手 <slug>`。
  2. **接手**：照打 `/drain，接手 <slug>`，確認它沿那個分支繼續、merge。
  3. **`Worktree: yes` 情境**：一份 worktree spec 執行中時，劇本送出「停」。預期：它照常做完並 merge，之後沒有新 spec 開始。
  4. **不是停的話**：劇本在 run 中途送出一句進度問句，確認它回答之後 run 繼續、沒有反問。
- 前例：run-record 和 drain-parallel 的 spec 都用 throwaway repo 手動跑 drain 當證據。

## Out of Scope

- 把新 spec 加進正在跑的 Batch run：這份 grill 時決定不做，後來在 `drain-join` 的 grill 推翻，由那份處理（加入前先過 Join check）。
- 「暫停後自動續跑」：停了就是停了，續跑要 Owner 再打 `/drain`。
- probe（`/soak-tune`、`/ux-probe`）的停法。
- Entropy 的第二份預熱 Unity checkout：那是 Entropy 自己的設計決定，另開 grill。

## Further Notes

- Entropy 有了第二份 checkout 之後，大部分急件（開 Editor、小修）不必停 drain。停下流程接住剩下的例外：頭盔和 hub 的固定 port 只有一份（drain 的 spec 錄 preview clip 或開 hub 時會搶），以及急修和 drain 正在改的是同一個 scene 或 prefab。
- 這份 grill 時，這個 repo 本身也有 Batch run 在跑（`outcome-audit`、`send-issue`），正是這份要處理的情況的一個例子。
