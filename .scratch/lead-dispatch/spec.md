Status: done
Merge: ask
Plan: no
Execute: inline
After: lead-overview — 用它抽出來的 `repo=` reader、Lead repo 與 Lead session 兩個詞，並改寫它的 `overview` skill 留下的一句

# lead-dispatch

## Problem Statement

Owner 改成從 **Lead repo** 下令，由 **Lead session** 到各個 repo 開 session 做事。kit 現在的規則假設每個 session 都是 Owner 親自打開、親自下指令的，交接的部分是空的：

- **授權**：`workflow.md` 要求動手前引用 Owner 的一句話，引不出來就要問。被派工的 session 收到的是 agent 寫的文字，規則沒說怎麼帶 Owner 的原話，也沒說怎麼分辨那是不是 Owner 說的。
- **提問**：被派工的 session 停在 `AskUserQuestion` 或 Guard 的 push 詢問時，派工的 session 收不到通知。Owner 不去翻側邊欄，就不知道有人在等。
- **回報**：沒有固定格式，派工的 session 得從一段文字猜做完了沒。
- **開工**：spec 寫完要先問 Owner 能不能 commit，但 Owner 很少在那時讀，這一問沒有擋下過任何 spec。commit 之後，plan 與執行又各要 Owner 手動開一個 session。
- **界線**：Lead repo 是私人的，目標 repo 有公司的、也有公開的，規則沒說什麼可以帶出去。Guard 也擋下從 Lead session 改 kit 的小改動。

## Solution

- 派工有一份共用規則。派工的 session 照固定格式寫 **Brief**，裡面有一段 `Authorization`，引用 Owner 的原話。
- 被派工的 session 動手前，用一個指令查那句話是不是 Owner 說的、當時在回答什麼。查到才算授權；Brief 本身永遠不算 Owner 的同意。
- 要 Owner 決定的事，在被派工的 session 裡問。Owner 不在場時，它用「結束這一輪並提問」，派工的 session 因此收得到通知，再用一行告訴 Owner。
- `Push: ask` 的 repo，Owner 不在場時由派工的 session 來 push，Guard 的詢問就出現在 Owner 所在的地方。
- 回報有固定格式，第一行就是結果。
- spec 寫完直接 commit，回覆附上連結與 agent 自己補上的幾點，然後只問一題：「開工」或「先放著」。選開工，就由一個新 session 從 plan 一路做到 merge。

## User Stories

1. As an Owner, I want my own words carried into every dispatched session, so that I am not asked again for what I already said.
2. As an Owner, I want a dispatched session to check that the words are mine, so that an agent's Brief never passes for my consent.
3. As an Owner, I want it to see what my "ok" was answering, so that a short reply is not stretched over more than I agreed to.
4. As an Owner, I want the Brief to state what my words do not cover, so that the scope does not grow on the way.
5. As an Owner, I want a session that cannot check the words to stop and ask me, so that a missing transcript never counts as a yes.
6. As an Owner, I want read-only work to start without that check, so that looking things up stays quick.
7. As an Owner, I want to answer a question in the session that has it, so that my answer is first-hand and the context is in front of me.
8. As an Owner, I want the Lead session to tell me in one line who is waiting and for what, with a link, so that nothing waits unseen.
9. As an Owner, I want to keep the question dialog when I am in that session, so that working there feels as it does today.
10. As an Owner, I want an answer I give in the Lead session to reach the dispatched one in my own words, so that I am not asked twice.
11. As an Owner, I want push prompts to appear where I am sitting, so that a session does not hang on one I cannot see.
12. As an Owner, I want Deploy paths still asked about before such a push, so that dispatching never deploys by surprise.
13. As an Owner, I want `Push: auto` and `Push: owner` repos to work as they do now, so that the policy I set per repo still decides.
14. As an Owner, I want every report to open with done, waiting, stopped or failed, so that I know the state from one line.
15. As an Owner, I want each report to say what was not verified, so that a finished job never hides a gap.
16. As an Owner, I want the Lead session to check a report against git before telling me, so that I hear facts, not claims.
17. As an Owner, I want the Lead session to look up its sessions' states before answering on progress, so that a notice that never came does not mislead me.
18. As an Owner, I want small work done by the Lead session itself under the target repo's rules, so that a one-line fix does not need a session.
19. As an Owner, I want a grill about one repo held in a session there with the background already given, so that the Lead session does not fill up with code.
20. As an Owner, I want a grill across repos held in the Lead session and each spec written into its own repo, so that the decisions stay together and the work stays apart.
21. As an Owner, I want to start a finished spec with one choice, so that I do not open two more sessions by hand.
22. As an Owner, I want `Merge: manual` and `Merge: ask` to keep their meaning after that choice, so that starting work is not agreeing to its merge.
23. As an Owner, I want to leave a committed spec waiting, so that I can still collect specs for a Batch run.
24. As an Owner, I want that question left out, with the reason, when the spec is blocked or a Batch run would take it, so that two sessions never build the same spec.
25. As an Owner on my phone, I want one sentence to send later when the app refuses to open a session, so that nothing is lost.
26. As an Owner, I want a private company repo given only what the work needs, so that my personal matters never reach colleagues.
27. As an Owner, I want a public repo given pointers only, so that nothing private is published by a commit or an Issue.
28. As an Owner, I want to make small kit changes from my planning repo, so that a workflow fix does not need a Proposal to myself.
29. As an Owner, I want every other repo still refused by the Guard, so that the kit does not change from anywhere.
30. As an Owner, I want a dispatched session to start the grill and write the spec itself, so that it does not stop on its first turn for a command only I can type.
31. As an Owner, I want those two commands used only on my request or a checked authorization, so that no session grills me unasked.
32. As an Owner, I want to open any repo directly and work as before, so that the Lead repo is the default and not the only way in.
33. As an agent being dispatched, I want one fixed Brief format, so that I can find the task, the limits and what done looks like.
34. As an agent dispatching, I want one fixed report format, so that I can act on a result without interpreting prose.
35. As an agent reading Owner messages, I want briefs left out and reminder-prefixed messages kept, so that every count and quote of the Owner's words is right.
36. As an Owner, I want a finished spec committed without being asked, so that I am not stopped for a document I rarely read at that moment.
37. As an Owner, I want a link to the spec and a list of what the agent filled in beyond the grill, so that I can check the parts I have not seen without reading it all.
38. As an Owner, I want to correct a committed spec later in my own words, so that committing early costs me nothing.
39. As an Owner, I want an uncommitted spec reported as still being written, so that the Overview never says it waits for me when it does not.

## Implementation Decisions

標「Owner」的是 Owner 決定的，其餘是技術決定。

### 規則放哪裡

- 新增一份 kit 共用規則 `skills/dispatch.md`，與 `triage.md`、`unattended-run.md` 同一種：不是 skill，由別處指過來。派工前讀，被派工的 session 開工前也讀。理由：每個 session 都要讀的 `global.md` 與 `workflow.md` 只加指標，不再變長。
- `global.md` 加一條指標，所以 `workflow.md` 還沒同步的 repo 也適用。
- 下面用兩個詞：**派工的 session** 是開 session 的那一個，通常是 Lead session；**Owner 在場** 指這一輪是由 Owner 的訊息開始的，不是 Brief、別的 session 的訊息或通知。

### 工作在哪裡做

| 工作 | 在哪裡 |
| --- | --- |
| 不需要 spec 的 | Lead session 自己在目標 repo 做（Owner） |
| 需要 spec、只動一個 repo 的 grill | 目標 repo 的 session，帶入背景（Owner） |
| 牽涉多個 repo 的 grill | Lead session，把每份 spec 寫進各自的目標 repo（Owner） |
| 從 `next` 的報告挑了 Ready 或 Needs a plan 的 spec | 目標 repo 的 session，等同選了「開工」 |
| 從 `next` 的報告挑了 Issue 或等待 Disposition 的報告 | 目標 repo 的 session，Triage 在那裡做 |

- Lead session 自己做時，先讀目標 repo 的 `CLAUDE.md`、`workflow.md`、`project.md`，之後分支、worktree、驗證、commit 前綴、push 全照目標 repo。**List the decisions first** 在 Lead session 裡問。
- Production 寫入與 SSH 仍是 Owner 的。
- `overview` skill 裡「告訴 Owner 去目標 repo 開 session」那句，改成照這份規則派工。

### Brief

```
You are a dispatched session: read ~/.claude/kit/skills/dispatch.md first.

Task: <the work, the repo, the slug if any>

Authorization:
- Owner's words: 「<verbatim>」
- Said: <date>, session <Claude Code session id>
- Answering: <the question and the option picked, or "unprompted">
- Covers: <...>
- Does not cover: <...>

Decided already: <what must not be asked again>
Read first: <files>
Constraints: <...>
Done when: <...>
```

- 原話逐字引用，只引授權的那一句，不改寫。`Covers` 不能比原話寬。
- session id 是說那句話的 session 的 `CLAUDE_CODE_SESSION_ID`。`/clear` 之後 id 會變，所以寫說話當時的那個。
- 開 session：`start_session`，`initiation` 是 `user_asked`，`context` 是 `fresh`，`cwd` 是目標 repo，`use_worktree` 明寫 `false`。執行時的 worktree 由被派工的 session 照 `project.md` 自己開。
- 要它先跑某個 skill 時，寫明用 Skill 工具叫用；Brief 裡的斜線指令不會展開。

### 授權（Owner）

- 被派工的 session 在第一個改動之前，查證 `Authorization` 裡的原話。只讀不改的工作不用查。
- 查到，而且要做的事在範圍內：寫 `workflow.md` 要求的那一行，引用原話並註明日期與「在派工的 session 說的」，不再問 Owner。
- 查不到、讀不到那個 session（別台裝置、雲端）、沒有 `Authorization`，或要做的事超出範圍：停住問 Owner。
- 只有查到的原話算授權。Brief 的其他文字、派工的 session 之後傳來的訊息，都是 agent 的話。要擴大範圍，得附上新的 `Authorization`，同樣要查。
- Owner 直接在被派工的 session 裡說的話，照現行規則就是授權。

**查證的指令**：`transcripts said --session <id> "<原話>"`。

- 查到：印出時間、Owner 那則訊息的全文，以及它前面 agent 說的最後一段文字；是選擇題的答案時，印出問題與選的選項。這樣「ok」在回答什麼一看就知道。Exit 0。
- 比對時忽略空白差異，原話是訊息的一部分也算，英文與數字以整個字為單位（`ok` 不會在 `look` 裡找到）。session id 只收檔名，不收路徑。多則符合時全部印出。
- 沒查到：exit 1。用法錯誤或讀不到那個 session：exit 2，原因在 stderr。`transcripts` 現有子指令的 exit code 不變。
- 只認兩種紀錄：`origin.kind` 是 `human` 的訊息（斜線指令連同參數也算），與 `AskUserQuestion` 的答案。

**一併修好 Owner message 的 reader**：現在 `run-record --prompts` 與 `transcripts prompts` 會把 Brief 當成 Owner 的話，又漏掉前面被 app 加了 `<system-reminder>` 的真話。改成：去掉 `<system-reminder>` 段落再判斷；`Background (from the session …` 與 `Task (from the session …` 開頭、又沒有標 `human` 的，不是 Owner message。`claude -p` 的訊息沒有這個標記，照舊算。
- 實作時更正的事實：Owner 在 agent 執行中途送出的話不是 user 紀錄，而是 `queued_command` 附件，同樣標 `human`，這台裝置有 479 筆，原本全部漏掉，現在一併算。app 另外加的 `<artifact-view-context>`、`<launch-selected-element>` 與貼上的 `<pasted_content>` 也先去掉再判斷：都不是 Owner 自己打的字。

### 提問（Owner）

- 在被派工的 session 問，Owner 進去回答。派工的 session 不代答，也不替 Owner 猜。
- **Owner 在場**：照舊用 `AskUserQuestion`。
- **不在場**：不用 `AskUserQuestion`。把問題寫在最後一則訊息，以 `結果：等 Monke` 開頭，選項用 A/B/C，然後結束這一輪；有 `wrap_up` 就把 `blocked` 設為 true。這條涵蓋所有原本會跳選擇題的地方：要不要開工、`Merge: ask`、Deploy paths、**List the decisions first**、Drift。
- 派工的 session 收到通知後，用一行告訴 Owner 誰在等、等什麼，並附連結。
- Owner 直接在派工的 session 回答了：它把原話連同新的 `Authorization` 用 `SendMessage` 傳過去，對方照樣查證。

### Push（Owner）

- `Push: ask`，Owner 不在場：被派工的 session 不 push，在回報寫出 repo、範圍與 commit 數。
- 派工的 session 收到後，先照 `workflow.md` 比對 **Deploy paths**，需要問就問，再用 `git -C <repo> push`。Guard 依目標 repo 的 Push policy 詢問。之後的 Deploy check 與 Production check 也由它做。
- Owner 在場時，照現行規則自己 push。
- `Push: auto`：照舊自己 push；碰到 Deploy paths 而 Owner 不在場，改為停住提問。`Push: owner`：照舊把指令交給 Owner，寫在回報裡。

### 回報（Owner）

最後一則訊息用這個格式，給 Owner 看的是繁體中文：

```
結果：完成｜等 Monke｜停下｜失敗 — <slug 或工作名稱>
Commit：<hash 與訊息，一行一個>
Push：<範圍，或沒 push 的原因>
Merge：<已 merge｜在 branch <名稱>｜不適用>
驗證：<跑了什麼、結果>
Monke 在這裡的決定：<一行一個，沒有就寫無>
沒驗證到的：<沒有就寫無>
下一步：<誰要做什麼>
```

- **停下**：照規則該停，例如 `Merge: manual`、等指定作業系統驗證、查到別人的 Claim。**失敗**：做不下去。**等 Monke**：後面接著問題。
- `wrap_up` 的 recap 第一句也寫結果，因為通知先引用 recap，而且只帶開頭約 400 字。
- `global.md` 要求回覆以 commit 清單開頭，被派工的回報改為結果那一行在前，清單緊接在後。
- 只寫在訊息裡，不另外 commit 檔案。
- 不是以 `結果：` 開頭的通知是進度，不是回報：subagent 每次交回都會結束一輪。派工的 session 不轉述。
- 派工的 session 告訴 Owner 之前，用 git 與 `slugs <slug>` 核對 commit、merge 與 `Status`。
- 派工的 session 回答進度前，先用 `list_sessions {"linked": true}` 查它派出的 session，不只等通知。
- 被派工的 session 自己又開了 session 時，收到對方的回報後，用同一個格式往上報。

### spec 寫完直接 commit（Owner）

- 每個 repo 都一樣：spec 寫完就 commit，`CONTEXT.md` 與 ADR 照舊在同一個 commit。不再問 `Commit`／`我再看看`。
- 回覆附上 spec 的連結，並列出 grill 沒談到、agent 自己補上的幾點；沒有就寫「沒有」。這份清單放在回覆裡，不放在問題的文字裡。
- Owner 事後更正：改 spec，再 commit 一次。那時已經開工的，把更正連同 `Authorization` 用 `SendMessage` 傳給執行的 session，由它在自己的分支上改，照 **When the spec turns out wrong** 判斷大小。
- 正在跑的 `/drain` 可能經 Join check 接走剛 commit 的 spec，Owner 還沒看過。照樣接受：`/drain` 開始時本來就能選「只跑這份清單」。
- 沒 commit 的 spec 從此是「還在寫」，不是「等 Owner 看」：
  - `workflow.md` 步驟 3「只為 commit 過的 spec 寫 plan」的規則不變，理由改成這個。
  - Overview 的「待審 spec」改成「寫作中 spec」，不再算等 Owner 處理的。這個改動在這份 spec 做，不動正在實作的 `lead-overview`。
  - `slugs` 的 `uncommittedSpecs` 欄位名稱與行為不變。
  - `CONTEXT.md` 的 **Owner**「reviews specs」改成「corrects specs」。`workflow.md` 的「The only document the owner reviews」改成唯一寫給 Owner 讀的文件。

### 「開工」（Owner）

- commit 之後只問一題，兩個選項：`開工`、`先放著`。每個 session 寫完 spec 都問，不限 Lead session。
- 以下情況不問，回覆裡用一句話說原因；spec 照樣已經 commit：
  - `After:`（或 `Overlaps: high`）指名的還沒在 `main` 上。
  - 主 checkout 有沒 commit 的 `.scratch/batch-run`：Batch run 會自己接走它。
  - `Worktree: no`，而且已有別的 slug 在執行。
- 選了開工：由 Owner 按下選項的那個 session 開新 session。不交給 Lead session 開，因為 app 通常拒絕由通知開始的那一輪開 session。
- `Authorization` 引用這個選項的答案。包含：這個 slug 從 plan 到 merge。不包含：改 spec 的決定、別的 spec、Push policy 以外的 push。
- 新 session 先用 `slugs <slug>` 確認沒有 Claim，然後 `Plan: yes` 的做步驟 3，接著做步驟 4，到 merge 與收尾為止。這是「每個步驟一個新 session」的例外，與 Batch run 並列。plan 由它自己寫，不另派 subagent：SDD 本來就把實作交給 subagent。
- `Merge: auto` 驗證全過就 merge；`ask` 還是要問（Owner），Owner 不在場就照「提問」停住；`manual` 停下並附證據（Owner）。
- Run record 留兩份：plan commit 之後一份 `--route plan`；結束時一份 `--route execute`，用 `--since` 從 plan 那份之後算，兩份不重複計算。
- 壓縮之後，照 `unattended-run.md` **After a compaction** 的做法重讀 `dispatch.md`、`workflow.md`、`project.md`、spec 與 plan。`global.md` 的 Compact instructions 加上：保留 Brief 的 `Authorization`。
- `start_session` 不存在、被拒絕，或停在等 Owner 信任資料夾：spec 已經 commit，照實說沒有開成，並給一句可以在目標 repo 直接送出的話：`執行 <slug>，從 plan 做到 merge`。

### 讓被派工的 session 能 grill、能寫 spec（Owner）

- kit 的 `gwd`、`ts` 拿掉 `disable-model-invocation: true`。`description` 寫明只在兩種情況叫用：Owner 要求，或 Brief 的授權涵蓋它而且查證過。
- 原版 `grill-with-docs` 與 `to-spec` 不是 kit 的檔案，不動。
- `workflow.md` 步驟 1、2 註明：被派工的 session 用這兩個。
- 這個條件只靠文字，沒有機制擋。

### 什麼可以離開私人的 Lead repo（Owner）

- 私人的公司 repo：只寫那件工作需要的，個人的事一律不寫。
- 公開的 repo：只寫指標，例如「2026-12-17 的 grill」，不寫內容，也不寫那個 repo 的名字。
- 適用於 Brief、spec、commit 訊息、Issue、`CONTEXT.md`。`Authorization` 的原話只留在 Brief，不抄進目標 repo 的檔案或 commit。
- 公開與否向 repo 的主機查；查不到就當作公開。

### 從 Lead repo 改 kit（Owner）

- 這一節沒有隨分支實作：它放寬 agent 自己的 Guard，agent 不動手。改法、測試與配套文字都在 `guard-lead-repo.patch`（在一次性 clone 裡套用後測試全過），2026-12-17 由 Owner 自己套用並 commit（`8a69338`）。
- Guard 放行：session 在 `repo=` 指到的 repo 裡，就能用編輯工具改 kit。其他 repo 照擋。用 `lead-overview` 抽出來的 reader，讀不到就照擋。
- 反方向不變：kit 的 session 仍只能寫 Knowledge base 的 inbox。
- 只限不需要 spec 的小改動，照 kit 的 `project.md`：開 worktree，commit 前跑完驗證指令。
- `workflow.md` **Project lessons**、Guard 的拒絕訊息與 `CONTEXT.md` 的 **Proposal** 一併加上這個例外。

### 其他文字

- 「一個步驟一個新 session」「Say where the authorization came from」與 `Merge: ask` 三處加指標。改了 `templates/workflow.md`，每個 repo 會再次過舊一次，這是必要的：直接 commit 與「開工」在每個 repo 都要有。
- `README.md` 補上 `dispatch.md`、`transcripts said`，與 `gwd`、`ts` 的變動。
- `CONTEXT.md` 加三個詞，隨實作的分支進 `main`：

```
**Dispatch**:
Opening a session in a target repo to do work the owner asked for, with a Brief. The dispatching session, usually a Lead session, hears back through the session's report and checks it against git before telling the owner. Needs the owner's words first; a Dispatch never creates consent.
_Avoid_: delegate (that is a subagent's), hand off, Issue (that waits for a Triage)

**Brief**:
The message a dispatched session starts from: the task, its limits, what done looks like, and an Authorization part quoting the owner. Written by an agent, so never itself the owner's consent: the dispatched session checks the quote before its first change.
_Avoid_: prompt, handoff document, spec

**Dispatched session**:
A session another session opened with a Brief. It asks the owner in its own conversation, and ends with a report whose first line says done, waiting, stopped or failed.
_Avoid_: child session, worker, subagent (that runs inside a session)
```

## Testing Decisions

- 好的測試只看外部行為：跑真的行程，檢查 stdout、stderr 與 exit code，不測內部函式。
- 兩個 seam，都是現有的：
  - Guard 的行程，前例 `tests/guard.test.cjs`。
  - `transcripts` 與 `run-record` 的行程，前例 `tests/transcripts.test.cjs`、`tests/run-record.test.cjs`。
- `transcripts said` 的案例：打字的訊息；選擇題的答案；前面有 `<system-reminder>` 的訊息；原話是訊息的一部分；空白不同；超過 80 字的原話；多則符合；印出前一段 agent 文字；Brief 裡的字查不到；別的 session 的訊息、通知、壓縮摘要、subagent 的紀錄查不到；agent 自己說過同一句話查不到；session 不存在是 exit 2。
- Owner message reader 的案例：Brief 不列；有 `<system-reminder>` 前綴的列出，而且不含前綴；只有 `<system-reminder>` 的不列；`claude -p` 的訊息照列。
- Guard 的案例：Knowledge base 的 checkout 與 worktree 能改 kit；其他 repo 仍拒絕；沒有 `knowledge_base.conf`、缺 `repo=`、不是目錄時拒絕；kit 改 Knowledge base 的非 inbox 仍拒絕；`git -C <別的 repo> push` 依目標 repo 的 policy。
- Overview 的案例：沒 commit 的 spec 顯示「寫作中 spec」，更新 `lead-overview` 加的測試。
- 規則文字沒有自動測試，照 `project.md` 在 scratchpad 的一次性 repo 手動驗證，留下輸出：
  - 派工一次，原話查得到：不問就動手，回報照格式。
  - 原話被改寫過：停住提問。
  - 範圍比「ok」前面的問題寬：停住提問。
  - Owner 不在場要提問：派工的 session 收到通知。
  - `Push: ask`：被派工的不 push，派工的 push 時 Guard 在那裡詢問。
  - spec 寫完：沒有問就 commit，回覆有連結與自己補上的幾點，然後只問「開工」或「先放著」。
  - spec 被 `After:` 擋住、`.scratch/batch-run` 存在、`Worktree: no` 而且有別的 slug 在執行：各自照樣 commit，不問，並說明原因。
  - 「開工」：`Plan: yes`、`Merge: ask` 的小 spec，一個 session 從 plan 走到 merge，留下兩份 Run record。
  - `gwd` 與 `ts` 能由 agent 叫用；沒有授權的一般對話不會叫用。

## Out of Scope

- 把規則檔變短或拆開（#55），與 Outcome audit 漏讀別的 repo 的 session（#53）：等實際派工一陣子。
- 開放 `drain` 等五個 skill 給 Lead session 啟動（#54）。
- Lead repo 改名，以及清掉 kit 公開檔案裡已經出現的私人 repo 名字。
- 雲端、SSH 與別台裝置的派工。`transcripts said` 讀不到那些 session，所以會停住問 Owner。
- 用機制擋下沒有授權的 `gwd`、`ts`，或驗證 Brief 的格式。
- 開 session 數量的上限與排程。

## Further Notes

### 已查證（2026-12-17，這台 macOS）

**一個 session 能不能從 plan 做到 merge**：各段都有實例，走完全程沒有。

- 有一個 session 寫完 plan 後接著用 `subagent-driven-development` 執行；整個 session 的 context 最高約 186k tokens，沒有壓縮。
- 有一個被派工的 session 從執行、審查、詢問做到 merge 與刪除 worktree。
- `/drain` 是一個 session 主持 plan、執行、驗證與 merge，但 plan 與執行交給 subagent。

**`start_session` 什麼時候直接開始**（工具說明，與這台裝置過去的紀錄）：

- `user_asked`：直接開始。指定別的資料夾（`cwd`）只能用這種，而且要 `fresh`。
- `offer`：跳出卡片，等 Owner 選「New session」或「Do it here」。
- `own_initiative`：只提議，Owner 點了才開始，7 天後過期。
- app 的說明另外寫：由別的 session 的訊息或自動事件開始的那一輪，會拒絕直接開始；例外是緊接在 Owner 自己那一輪之後的通知。被派工的 session 在做它的任務時可以開。
- 從 Remote Control 下的訊息曾被拒絕（2026-10-23），回到桌面 app 再說一次就成功。提議也有幾次沒有顯示。

**設了 `disable-model-invocation: true` 的 skill**：

- Skill 工具拒絕，錯誤訊息明說不要用別的方式照做。過去有一個被派工的 grill 因此停在第一輪。
- 所以不叫 agent 去讀 `SKILL.md` 照做，改為拿掉 kit 自己兩個短名的限制。`lead-overview` 用代用的 skill 測過，拿掉之後 agent 能叫用。

**通知**：

- 派工的 session 只在對方結束一輪時收到通知。對照四個被派工的 session，等待 `AskUserQuestion` 的期間都沒有通知，最長 3 分 14 秒。
- 對方結束一輪並在等 Owner 時，通知會寫明「waiting on the user」。
- 有一個派工的 session 連續收到 10 則後就沒有再收到。

**原話**：

- `run-record --prompts --session <id>` 讀得到別的 repo 的 session，約 0.05 秒。
- 它把 Brief 列成 Owner 的話、漏掉有 `<system-reminder>` 前綴的訊息，而且每則只印 80 字。
- 這台裝置的紀錄裡，18 份 Brief 都沒有標 `origin.kind: human`；在 app 裡打字的 Owner 訊息都有。

### 沒有查證

- 同一個 session 從 plan 走到 merge 的全程。
- 被派工的 session 用 `user_asked` 再開一個 session，以及它的回報能不能一路傳回 Lead session。
- 通知的上限是不是固定 10 則。
- 現在從 Remote Control 開 session 是否仍會被拒。
- Guard 的 push 詢問期間沒有通知：由「只在結束一輪時通知」推論，沒有實測。
- 紀錄格式不是公開介面。app 改版拿掉 `origin.kind` 時，`said` 會查不到，結果是多問 Owner，不會誤放行。
- `gwd`、`ts` 本身拿掉那一行後的行為。

### 其他

- 來源：2026-12-17 在另一個 repo 的 grill，與同日在這裡的一輪 grill。六個問題（授權、提問、push、回報、兩個短名、`Merge: ask`）Owner 都選了建議的做法。spec 直接 commit、只問要不要開工，是同日稍後 Owner 在派工的 session 裡決定的，原話查證過；那裡統計，commit 前的那一問 13 次都選了 Commit。
- `Plan: no`、`Execute: inline`：改的是規則文字、Guard 的一個條件與一個子指令，彼此引用，由一個 session 做比較不會寫出互相矛盾的句子。
