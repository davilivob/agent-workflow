Status: ready-for-agent
Merge: ask
Plan: no
Execute: inline
Request: #22

# specs-review

## Problem Statement

一個 repo 常常在短時間內連續 grill 好幾份 spec。每場 grill 只看到自己那份和之前已經寫好的；後面的 grill 改了前面的決定，卻不會回頭改前面的 spec。直接 `/drain` 的話，Batch run 會照字面執行：

- 前面的 spec 做出某個東西，後面的 spec 又把它刪掉（白工）
- 兩份 spec 對同一件事的決定對不上
- grill 之前的舊說法還留在 spec 裡，改名後也留下舊詞
- 兩份各寫死一份清單，其實一條通用規則就能涵蓋
- `After:`、`Overlaps:` 寫錯，或只寫了一邊
- glossary 的名詞已經涵蓋不了它現在的範圍

`drain` 第 1 節只讀 spec 來分組、排順序，不檢查 spec 之間的內容是否一致。Batch run 一旦確認就不再問人，所以這些問題要在 drain 之前、Owner 還在場的時候解決。

Owner 開跑前也不知道這次 run 大概要多久、耗多少 token、該用哪個 model 和 effort、要分幾次跑。這些只有在開 session 之前決定才有用。另外，常常有些小事會讓 run 中途失敗，例如沒 commit 的檔案擋住 merge、要先關掉的程式；這些是 Owner 在確認那一刻就能處理掉的。

來源：Entropy（2ENTER/Entropy @ efdfbbec）2026-11-29 連續 grill 了四份 spec，事後用一場跨 spec 的 grill 修齊，結果見 Request #22。

## Solution

新增 kit skill `/specs-review`，跑一次 **Specs review**（`CONTEXT.md`）：

1. 把會進 Batch run 的 spec 一起讀過，連同 `CONTEXT.md` 和相關的 ADR，找出上面六種問題。
2. 不需要 Design decision 的，session 自己直接改，附一行理由，Owner 要推翻就 revert。
3. 真正的 Design decision 才照 `grilling` 一輪一輪問 Owner；決定當場寫進 spec、`CONTEXT.md` 和 ADR，每輪 commit 一次。一個都沒有就不開 grill，直接報告「可以 drain」。
4. 結尾估算這次 run：時間、token、model 與 effort、要分幾次跑。

另外：

- `workflow.md` 講 Batch run 的地方加一句：drain 之前應該先跑 `/specs-review`（建議，不強制）。
- `drain` 第 2 節確認清單時：run 裡有兩份以上 spec，提一句可以先跑 `/specs-review`；並列出會讓 run 中途失敗、Owner 現在就能處理的事。

## User Stories

1. As an Owner, I want to run `/specs-review` before `/drain`, so that contradictions between specs grilled in separate sessions are found while I'm still here to answer.
2. As an Owner, I want the review to read every spec the Batch run would take, so that nothing in the run is left unchecked.
3. As an Owner, I want the review to use the same scope as `drain` section 1 (Ready and Needs a plan), so that what is reviewed is what will run.
4. As an Owner, I want it to read every committed file in each spec's directory, plus `CONTEXT.md` and the ADRs that touch the area, so that decisions recorded outside `spec.md` are checked too.
5. As an Owner, I want it to find decisions that contradict each other or `CONTEXT.md`, so that the run does not build two incompatible things.
6. As an Owner, I want it to find work an earlier spec does that a later spec undoes, so that the run does not do throwaway work.
7. As an Owner, I want it to find lists that two specs hard-code where one general rule would do, so that the specs share one rule.
8. As an Owner, I want it to find sentences left over from before a decision changed, and old names left after a rename, so that the run does not follow a stale sentence.
9. As an Owner, I want it to check that `After:` and `Overlaps:` are right and written on both sides, so that the run orders and groups the specs correctly.
10. As an Owner, I want it to check that each glossary term still fits what it now covers, so that a term that outgrew its name gets renamed before code is written with it.
11. As an Owner, I want fixes that need no Design decision applied without asking me, each with a one-line reason, so that I only answer what is mine to decide.
12. As an Owner, I want to overrule any such fix by a revert, so that the session's call is never final.
13. As an Owner, I want only Design decisions put to me, in `grilling` rounds, so that the review costs me as few answers as possible.
14. As an Owner, I want no grill at all when no Design decision is found, just a report that the specs are ready to drain, so that a clean batch costs me nothing.
15. As an Owner, I want each round's decisions written into the specs, `CONTEXT.md` and ADRs and committed that round, so that nothing decided lives only in chat.
16. As an Owner, I want to accept those changes from the diff, without a `/to-spec` or a separate spec review, so that patching existing specs stays quick.
17. As an Owner, I want every commit the review makes prefixed `[specs-review]`, so that one decision that touches several specs stays one commit and is easy to find.
18. As an Owner, I want two specs merged when the review shows they are one piece of work, with their headers combined by fixed rules, so that I'm not asked mechanical questions.
19. As an Owner, I want to be asked the merged spec's `Merge:`, so that the merge mode is still mine.
20. As an Owner, I want a deleted spec directory to go through the existing deletion rule (each decision's new home listed for my approval), so that merging specs loses no decision.
21. As an Owner, I want every other spec's `After:` and `Overlaps:` that pointed at a merged-away spec to point at the merged one, so that no reference dangles.
22. As an Owner, I want the review to end with an estimate of the run, so that I know before starting how long it takes and what it costs.
23. As an Owner, I want the estimate to follow the order and the Together/Alone groups `drain` section 1 would produce, so that it estimates the run that will actually happen.
24. As an Owner, I want the estimate to give time, tokens, the model and effort for the conducting session, and how many `/drain` runs it takes before the Context limit, each with a one-line basis, so that I can choose the model and effort before opening the drain session.
25. As an Owner, I want the estimate based on this repo's past `/drain` sessions on this device when there are any, so that it reflects how this repo's runs actually went.
26. As an Owner, I want the estimate to say it has no history and low confidence when there are none, so that I don't trust a guess as a measurement.
27. As an Owner, I want the review to work with a single spec too, checking it against `CONTEXT.md` and estimating the run, so that I can get an estimate for any drain.
28. As an Owner, I want `/specs-review` started only by me, so that a session never launches a review on its own.
29. As an Owner, I want the review to suggest `/clear` first when the session has crossed the Context size threshold, so that a large batch does not force a compaction mid-review.
30. As an Owner, I want to `/clear` after the review and start `/drain` fresh, so that the conducting session's context is not spent on the review.
31. As an Owner, I want `workflow.md` to say drain should be preceded by a Specs review, so that every repo on the kit learns the habit.
32. As an Owner, I want `drain` section 2 to mention `/specs-review` when the run holds two or more specs, without blocking, so that I'm reminded but still free to start.
33. As an Owner, I want `drain` section 2 to list uncommitted files in `main`'s checkout, marking those the run's specs will touch, so that I can commit or stash them before a merge fails on them.
34. As an Owner, I want `drain` section 2 to list the preconditions `project.md`'s Verification states (a program to close, a hub to open), so that a verification does not fail for a reason I could have fixed.
35. As an Owner, I want those blockers only listed, not enforced, so that I decide whether to fix them or start anyway.

## Implementation Decisions

- **新 kit skill `specs-review`**：設 `disable-model-invocation: true`。`setup.sh` 本來就會連結 `skills/` 底下每個目錄，安裝不用另外做事。開頭先讀 `docs/agents/workflow.md` 和 `docs/agents/project.md`；Session title 的 Phase 用 `review`。
- **範圍**：`drain` 第 1 節會放進 run 的 spec（Ready、Needs a plan），查找方式相同。只有一份 spec 時，跨 spec 的檢查沒東西可比，只剩跟 `CONTEXT.md` 的對照和估算。
- **讀什麼**：每份 spec 的 `.scratch/<slug>/` 裡已 commit 的全部檔案、`CONTEXT.md`、碰到這些 spec 範圍的 ADR。Request #22 說的「decisions 檔」這樣就涵蓋到了，不管 repo 怎麼命名。
- **六種檢查**：互相矛盾（spec 之間，或跟 `CONTEXT.md`）；後面的 spec 把前面做的拆掉；一條規則就能涵蓋的清單；過期的句子與改名後的舊詞；`After:`、`Overlaps:` 寫錯或只寫一邊；glossary 的詞跟它現在涵蓋的範圍對不上。
- **先檢查再問**（比照 Rule audit）：不需要 Design decision（`CONTEXT.md`）的修正，例如過期的句子、補上對稱的 `Overlaps:`、殘留的舊詞，當場直接改，理由一行寫進 commit message；Owner 要推翻就 revert。Design decision，例如合併兩份 spec、名詞改名，照 `grilling` 一輪一輪問 Owner。一個 Design decision 都沒有：不開 grill，報告這批 spec 可以 drain。
- **落地**：每輪的決定當場寫進 spec、`CONTEXT.md` 和 ADR，當輪 commit 到 `main`，照 `workflow.md` **Commits** 對「不屬於某個分支自己的工作」的規定。Owner 從 diff 接受；不跑 `/to-spec`，也不走 step 2 的審 spec。
- **前綴**：`workflow.md` **Commits** 加一個前綴：Specs review 做的每個 commit 都用 `[specs-review]`。
- **合併兩份 spec**（規則寫進 `workflow.md`，review 時不必為這些發問）：
  - `Plan:` 任一份是 `yes` 就是 `yes`；`Execute:` 任一份是 `sdd` 就是 `sdd`。
  - `After:`、`Overlaps:` 取兩邊的聯集，去掉指向彼此的那幾條。
  - 其他 spec 的 `After:`、`Overlaps:` 指向被併掉那份的，改成指向合併後那份。
  - `Request:` 兩邊都保留。
  - `Merge:` 問 Owner。
  - 刪除被併掉的 `.scratch/<slug>/`，照 **Spec and Plan** 現有的刪除規則。
- **估算**：在 review 結尾，只寫在對話裡，不存檔。
  - 依據 `drain` 第 1 節對這批 spec 會排出的順序與 Together/Alone 分組。
  - 內容：實際時間、token（output、cache read、cache write）、主 session 的 model 與 effort、Context limit 會把它切成幾次 `/drain`；每一項附一行依據。
  - 依據的來源：這台機器上 Claude Code session 紀錄裡，這個 repo 過去的 `/drain` session（每 KB spec 的工作時間與 token；主 session 開跑時的 context 與每份 spec 長多少），加上 spec 的份數、大小、`Plan:`、`Execute:`、`Worktree:`、`Overlaps:` 和要跑的驗證。這台機器上沒有過去的 session：只用 spec 推估，並說明沒有紀錄、信心低。
- **先 `/clear`**：開始時，如果 `Context size:` 那一行說 session 已經過門檻，先建議 `/clear` 再開始 review。不另訂門檻。
- **`workflow.md`** 講 Batch run 的地方加一句：如果 `/drain` 的 spec 是在不同場 grill 裡寫成的，drain 之前應該先跑 `/specs-review`。只是建議，不是關卡：不留記號檔，`drain` 也不檢查。
- **`drain` 第 2 節**，寫清單時、發問之前：
  - run 裡有兩份以上 spec：加一行建議先跑 `/specs-review`，不擋。
  - **阻礙**：`main` checkout 裡沒 commit 的檔案（標出 run 的 spec 會碰到的那些），以及 `project.md` 的 Verification 寫明的前提。只列出來；Owner 處理完再開跑，或照跑。
- **`CONTEXT.md`**：新增詞條 **Specs review**（已跟這份 spec 一起寫好）。

## Testing Decisions

- 好的測試只看外部行為：skill 說了什麼、跑完 repo 變成什麼樣，不看 skill 怎麼措辭。
- **Seam 1：手動跑 `/specs-review`**。在 session 的 scratchpad 建一個用完即丟的 repo，放 kit 的 `workflow.md` 和三份已 commit 的 spec，刻意埋：
  - 兩份 spec 之間的矛盾
  - 只寫了一邊的 `Overlaps:`
  - 決定改了之後留下的過期句子
  - 兩份其實是同一件工作的 spec（要合併，屬於 Design decision）

  照這個 worktree 的 `skills/specs-review/SKILL.md` 實際跑一次。要確認：只寫一邊的 `Overlaps:` 和過期句子沒問就改了，commit 帶 `[specs-review]` 和理由；矛盾和合併是以 `grilling` 的問題提出；回答合併之後，合併後的標頭照上面的規則、`Merge:` 有問、刪除時逐條列出每個決定的新去處；估算列出順序、說明沒有紀錄與信心低、給出時間、token、model、effort 和要分幾次跑。再拿一個只有一份乾淨 spec 的 repo 跑一次：不開 grill，報告可以 drain，並給估算。保留對話輸出作為證據。
- **Seam 2：`drain` 第 2 節**。同一個用完即丟的 repo，放兩份 spec 和一個其中一份會碰到的未 commit 檔案，跑 `/drain` 到發問那一步：清單建議先跑 `/specs-review`，並把那個未 commit 的檔案列為阻礙。回答 stop；什麼都沒變。
- 再跑 `project.md` 的 Verification 指令。不加自動測試：兩個 skill 都沒有能被測試呼叫的程式碼。

## Out of Scope

- 沒跑過 Specs review 就擋下 `/drain`，或任何「跑過了」的記號。
- 把估算或 run 的實際數字寫進 repo，用來校正之後的估算。
- 讀其他機器的 session 紀錄。
- 在 `/drain` 裡或無人值守時跑 Specs review。
- 改 `/next`。

## Further Notes

- Request #22 原本把 skill 叫 `pre-drain`；Owner 改成 **Specs review**／`/specs-review`：「Drain review」或「Batch review」會被讀成像 code review 那樣的事後審核。
- Entropy 的試跑（Request #22 的 Tried）：三輪、四份 spec 約 77 KB、約 18 分鐘，context 過 150k 後中途 `/compact` 一次。這就是建議先 `/clear`、以及不把 review 放進 drain 主 session 的原因。
- Request #22 的 Touches 列了 `README.md` 的 skill 清單；`README.md` 沒有 skill 清單，所以不改它。
