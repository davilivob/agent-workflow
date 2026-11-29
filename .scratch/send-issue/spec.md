Status: done
Merge: ask
Plan: no
Execute: inline
After: triage
Overlaps: outcome-audit — medium: 這份把 Request 全面改名成 Issue，outcome-audit 會寫出用到 Request 的 skill 文字和 Triage 裁決。兩份誰先 merge 都行：outcome-audit 先 merge 的話，這份執行時要把它的檔案一起改名；這份先 merge 的話，它會改掉 outcome-audit spec 裡的用詞，outcome-audit 就照 Issue 實作。merge 後跑 Verification 指令，再 `grep -rnw 'Request\|Requests' templates skills global.md CONTEXT.md hooks` 確認沒有漏改

## Problem Statement

Owner 在工作中常會岔出一些分支，討論後決定「之後來 grill」或「先記著」，但一直沒有穩定的地方放。試過 `todo.md`，效果不好：Owner 平常不會去翻，`/next` 也不掃。agent 常說「這件事我們之後來 grill」，這些事最後卻常常不了了之（例：Entropy 的 Demo-12）。Owner 怕發生這種情況，乾脆在同一個 session 裡當場 grill 完，結果打斷了手上的工作。所以「之後來 grill」實際上不成立。

現有工具也接不住這種需求。`send-request` 只能由 Owner 手動跑，目標和來源是同一個 repo 時還會直接停下（`triage` 會拿掉這條）。另外，它的名字和術語 **Request** 都假設對象是別人，但開給自己的東西不是在「請求」誰。

還有兩個相關的問題：

- 「記一下」不可靠。global.md 把它當成寫 **Note** 的指令，但 Owner 說這句話時，可能是要記在 Note、Issue，也可能是記在 repo 裡的文件。
- 一個已經 grill 完、只差執行的分支，如果開成 Issue，格式不受約束，留下的紀錄比 spec 差。這種情況應該直接寫成 spec。

## Solution

工作途中被擱置、還沒 grill 的分支，開成一個 **Issue**，放在它要改的那個 repo。`/next` 本來就會列出 open Issues；開 Issue 不動任何檔案，不影響目前的分支和其他 session，而且跨裝置都看得到。

- 術語 **Request** 全面改名為 **Issue**，skill `send-request` 改名為 `send-issue`，agent 也可以自己呼叫它。
- agent 看到討論中出現被擱置的分支時，用一行提議怎麼處理：還沒 grill 的，提議開 Issue；已經討論完整的，提議 `/to-spec`；能當場做完的，提議 Direct。Owner 說「之後 grill」「先記著」時也照這個分流。
- agent 不准空頭延後：說「之後再處理」的事，同一個 turn 裡就要落到 `/next` 掃得到的地方，否則就當場 grill，或明說放棄。
- Owner 要求記錄、但沒指定去處時，由 agent 判斷是 Note、Issue 還是 repo docs，並在動手前講明。

## User Stories

1. As an Owner, I want a branch I set aside mid-work to become an Issue in the repo it would change, so that it shows up in `/next` instead of being forgotten.
2. As an Owner, I want filing an Issue to change no file in any repo, so that the branch I'm on and other sessions are untouched.
3. As an Owner, I want an Issue to be visible from every device, so that a branch set aside on one machine can be picked up on another.
4. As an Owner, I want the agent to offer, in one line, to file an Issue when a branch is being set aside, so that I don't have to remember to ask.
5. As an Owner, I want saying "之後 grill" or "先記著" to make the agent file one, so that my usual words are enough.
6. As an Owner, I want to see each Issue's full title and body and answer send, edit or drop before it goes, so that nothing the agent summarised from the conversation is filed without my reading it.
7. As an Owner, I want one question per branch, so that setting aside several branches doesn't bury me in prompts.
8. As an Owner, I want a branch that is already fully discussed to go through `/to-spec` instead of an Issue, so that what is left behind has the spec's full, uniform format.
9. As an Owner, I want a branch that fits in the current session to be offered as Direct, so that small things get done instead of parked.
10. As an Owner, I want the agent never to say "we'll handle this later" without, in the same turn, landing it as an Issue, a change to a spec not yet executed, a new spec, or a Direct change, so that "later" always means something.
11. As an Owner, I want a deferral that cannot land anywhere to be grilled on the spot or dropped out loud, so that nothing is silently promised.
12. As an Owner, I want a change to a past decision to be written into its spec when that spec has not been executed yet, so that the executing session builds the corrected version.
13. As an Owner, I want a deferral that touches a spec already `done` to become an Issue, since `/next` no longer reads done specs, so that it is still found.
14. As an Owner, I want an Issue for something still to be grilled to carry the conversation's context and an `## Open questions` list, so that a later `/grill-with-docs <URL>` can pick it up without the lost chat.
15. As an Owner, I want an Issue to myself to have `From:` as this repo and no `## Tried`, so that the body has no section that makes no sense.
16. As an Owner, I want the term **Issue** used everywhere the kit now says Request, so that the word matches what it is: a GitHub or Gitea issue, from another repo or from the repo itself.
17. As an Owner, I want the skill named `send-issue`, so that its name matches the term.
18. As an Owner, I want **Proposal** kept, now meaning an Issue to the kit, so that the kit's change intake keeps its own word.
19. As an Owner, I want Triage's verdicts to read Apply, Grill, Issue and Drop, so that the verdict names match the glossary.
20. As an Owner, I want `/next`'s group to be called Issues and a spec to carry `Issue: #<n>`, so that every place reads the same.
21. As an Owner, I want specs already `done` left as they are, so that history is not rewritten.
22. As an Owner, I want specs not yet executed to use the new terms, so that they are built with them.
23. As an Owner, I want ADR 0001 to gain an Amendment for the rename, not be rewritten, so that the record of why stays intact.
24. As an Owner, I want an Issue that cannot be sent (no `gh` or `tea`, not logged in, no access) treated as a problem with this device, fixed first, and then sent the normal way, so that there is no second, weaker channel.
25. As an Owner, I want commands only I can type, such as `gh auth login`, handed to me, so that the agent does not stall or guess.
26. As an Owner, I want no local file or commit as a fallback when sending fails, so that ADR 0001's "filing commits nothing" still holds.
27. As an Owner, I want "take notes" to be what asks for a Note, instead of "記一下", so that a Note is only written when I mean one.
28. As an Owner, I want the agent to decide, when I ask for something to be recorded without saying where, among a Note, an Issue and repo docs, and say which and why in one line before writing, so that I can redirect it.
29. As an Owner, I want the Guard's denial message to point to `/send-issue`, so that the hint still works after the rename.
30. As an Owner, I want an Issue to go to the repo it would change — usually this one, the kit for a workflow lesson — so that it lands where its Triage happens.

## Implementation Decisions

- **術語改名 Request → Issue**（`CONTEXT.md`）：
  - **Request** 條目改成 **Issue**：「A GitHub or Gitea issue filed in a repo asking it to change something, from another repo or from the repo itself (anything the owner set aside for later)」；`_Avoid_` 改成 Request（並拿掉舊的「issue (that is a local ticket under a spec)」）。
  - **Proposal** 改成「An Issue to the kit」；**Triage**、**Channel**、**Unknown** 等定義裡的 Request 一併改名；Triage 的裁決 **Request** 改成 **Issue**。
  - 不新增「停車」之類的術語，它就是一個開給自己的 Issue。
  - `CONTEXT.md` 的改動在實作開始時，於實作的分支上以 `[send-issue] context:` 第一個 commit 送出。理由：triage 落地前就改 glossary 的話，`main` 上會出現 glossary 叫 Issue、規則還叫 Request 的不一致。
- **`workflow.md`**：**Requests** 整節改成 **Issues**；Continue 的 **Requests** 群組改成 **Issues**；step 2、4 的 `Request: #<n>` 改成 `Issue: #<n>`；**A real dependency** 的 `After: <owner/repo>#<n>` 說明跟著改名；Triage 的裁決名稱跟著改。
- **新規則「不許空頭延後」**，放在 `workflow.md`（它講的是 Issue、spec 和 Direct，都是 workflow 的概念）：agent 說某件事「之後再處理／之後來 grill」時，同一個 turn 裡必須按它的狀態落到下面其中一處：
  - 還沒 grill 的 → 開 Issue（經 `send-issue`，Owner 看過全文才送）；
  - 已經 grill 完、只差執行的 → Owner 跑 `/to-spec`；
  - 改的是過往決策，而那份 spec 還沒執行 → 修改那份 spec；已經 `done` 的 → 開 Issue；
  - 能在這個 session 做完的 → 當場走 Direct。
  落不了地的，只能當場 grill，或明說放棄。
- **agent 主動提議**：同一條規則的入口。討論中出現被擱置的分支時，agent 用一行提議上面四種去處之一；Owner 說「之後 grill」「先記著」時也照此分流。
- **`send-issue`**（由 `send-request` 改名）：
  - 拿掉 `disable-model-invocation: true`。
  - Owner 手動跑和 agent 主動開，都照第 3 節逐份審閱：顯示標題和全文，`AskUserQuestion` 問 send／edit／drop，一個分支一題。由 Triage 呼叫時不重問，維持 triage 的規定。
  - 草稿格式沿用 From／What／Why／Touches。Why 寫對話當時的脈絡（在討論什麼、已經決定什麼）；要 grill 的另加 `## Open questions` 列出未決的決定。開給自己時 `From:` 寫自己，不寫 `## Tried`。
  - 第 1 節的「On failure stop and show the output」改成：送不出去，代表這台電腦的環境有問題，先排除（需要 Owner 輸入的指令交給 Owner），再照正常流程送。不設備案：不存本地檔、不 commit。
  - 目標選這件事要改的那個 repo：通常是目前的 repo；workflow 的教訓開到 kit，成為 Proposal。
  - 不用 label 區分「要 grill」和「只是記著」：Issue 的 Triage 本來就會問 Apply／Grill／Drop，而且 label 在 Gitea 上要另外建。
- **`global.md`**：
  - Knowledge base 的 **Write a Note** 裡，「the owner saying "記一下" counts as asking」改成「take notes」。
  - 新增一條：Owner 要求記錄、但沒指定去處時（「記一下」「記著」之類），agent 從 **Note**、**Issue**、repo docs（`project.md`、`docs/silent-failures.md`、`CONTEXT.md` 等）選一個，動手前用一行講明去處和理由，Owner 可以改。
- **其他用到舊名的地方**一併改名：`sync-workflow`、`drain`、`generate-kit-proposal`、`next`、Guard 拒絕訊息裡的 `/send-request` 及其測試斷言、`setup.sh` 若有列出 skill 名。實作時 grep `send-request` 和 `\bRequests\?\b` 找出全部。
- **ADR 0001**：檔名和原文不動，加一段 `## Amendment <date>: Request renamed Issue`，說明改名和理由。
- **spec 的用詞**：已經 `done` 的舊 spec 不動。執行時還沒執行的 spec（目前是 `outcome-audit`）用詞一起改。
- **已安裝的 skill**：改名後，`~/.claude/skills/send-request` 的連結或副本要照 `setup.sh` 的方式換成 `send-issue`，確保 `/send-issue` 叫得到、舊名不殘留。

## Testing Decisions

- 好的測試只看外部行為：agent 提議了什麼、問了什麼、送出的 issue 長什麼樣，不看措辭。
- **Seam：在 scratchpad 的拋棄式 repo 手動跑**（沿用 `triage` 和 `specs-review` 的做法），照這個 worktree 的 skill 檔：
  - `/send-issue` 開給自己：確認沒有停在「同一個 repo」、`From:` 是自己、沒有 `## Tried`、要 grill 的帶 `## Open questions`，而且送出前有 send／edit／drop 那一題。拋棄式 repo 沒有能開 issue 的 origin 時，只跑到發問那一步。
  - 不許空頭延後：在拋棄式 repo 的對話裡分別製造三種情況，確認 agent 的一行提議分到對的去處：一個還沒討論的分支（→ Issue）、一個已經討論完整的分支（→ `/to-spec`）、一個小到能當場做的（→ Direct）。
  - 送不出去：在 `gh` 未登入的環境（例如設一個空的 `GH_CONFIG_DIR`）跑 `/send-issue`，確認 agent 先排除問題、交出 `gh auth login`，沒有寫本地檔或 commit。
  - 記錄去處：說「記一下」加三種不同性質的內容，確認 agent 在動手前講明去處（Note／Issue／repo docs）。
- **改名完整性**：`grep -rnw 'Request\|Requests\|send-request' templates skills global.md CONTEXT.md hooks tests setup.sh` 只剩刻意保留的（`_Avoid_` 和 ADR 的 Amendment）。
- 再跑 `project.md` 的 Verification 指令（含 `guard.test.cjs` 裡改過的 `/send-issue` 斷言）。不另加自動測試：其餘改的都是 skill 和規則文字，沒有能被測試呼叫的程式碼。

## Out of Scope

- `triage` spec 本身的內容（Triage 共用流程、Self-applied、拿掉「同 repo 就停」、從 Triage 送出不重問）：這份接在它後面，只改名。
- 搬移其他 repo 裡既有的 `todo.md`。
- 改 `/next` 列出 Issues 的方式（每列的欄位、排序）。
- 已經 `done` 的舊 spec 的用詞。
- 在其他 repo 跑 `/sync-workflow` 把新的 `workflow.md` 帶過去：照常由 Owner 決定何時跑。

## Further Notes

- 這份 grill 一開始落成了 [davilivob/agent-workflow#24](https://github.com/davilivob/agent-workflow/issues/24)。Owner 隨即指出：已經討論完整、只差執行的內容應該走 `/to-spec`，因為 Issue 的格式不受約束，留下的紀錄不如 spec。這就是「不許空頭延後」裡 Issue 和 spec 分流的由來。這份 spec commit 後，#24 留言指向本檔並關閉（關閉前先問 Owner）。
- 改名的理由：開給自己的東西不是在「請求」誰；而且這正是 Owner 在 vibe coding 之前用 git issue 做的事。只改 skill 名、保留術語的話，名字和概念會對不上，所以選了全套改名，接受改動範圍廣的成本。
- 「記一下」本來就有歧義：Owner 要寫 Note 時會說「take notes」；「記一下」可能指 Note、Issue，或 `project.md` 等 repo 文件，所以交給 agent 判斷並講明。
- 送不出去不設備案的理由（Owner 原話大意）：離線時本來就用不了 Claude，這套工作流本來就需要 `gh`，沒登入就去登入。送不出去代表這台電腦當下有更大的問題，應該先排除。
- 在 triage 和這份落地之前的過渡期，「不許空頭延後」還沒寫進任何檔案。

## Comments

- 執行時修正的事實：改名完整性的 grep 除了 `_Avoid_` 和 ADR，還會留下 `skills/sync-workflow` 的 `Request watch`：那是已移除功能在其他 repo `project.md` 裡的行名，`/sync-workflow` 要照字面比對才刪得掉，所以刻意保留。outcome-audit 的 `hooks/drift.cjs`、`tests/drift.test.cjs` 沒有 Request 可改，要改的只有 `skills/outcome-audit/SKILL.md`。另外 `templates/issue-tracker.md` 和 `templates/claude-section.md` 原本把 `.scratch/` 的 spec 叫做 Issues，舊 `_Avoid_` 拿掉後會和新術語衝突，一併改寫。
- `.scratch/drain-stop/spec.md`（尚未執行）仍用 Request：Batch run 的指示是不動它，留給它自己執行時改。
