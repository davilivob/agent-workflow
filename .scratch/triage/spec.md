Status: ready-for-agent
Merge: ask
Plan: no
Execute: inline
Overlaps: run-record — low: 兩份都改 `workflow.md` 和 `specs-review`，但區塊不同（這份改 **Requests** 和 specs-review 的發現處理；run-record 改 step 3/4、Direct 和 specs-review 的估算）

# triage

## Problem Statement

kit 裡至少有四個地方在做同一件事：把一批發現（或一份 Request）攤給 Owner，讓 Owner 逐條裁決；沒有 Design decision 的就由 session 自己處理。但每個地方各寫一套，用詞和選項都不一樣：

| 地方 | 沒有 Design decision 的 | 有 Design decision 的 |
| --- | --- | --- |
| Rule audit | session 直接套用，Owner 用 revert 推翻 | 最多 4 條改問 Owner |
| Specs review | 直接改，理由寫進 commit，Owner 用 revert 推翻 | 當場用 `grilling` 問 |
| Request 的 Triage | — | apply／drop／grill（grill 指之後由 Owner 手動開） |
| Outcome audit（`outcome-audit` spec） | — | Apply／Request／Drop |

再加一個 skill 就會多一套略有出入的寫法；規則一改，四處要一起改，漏一處就悄悄不一致。

另外：
- 一條發現如果屬於這個 repo、但 Owner 想晚點再處理，目前沒有地方放，只能留在報告裡等人想起來。`send-request` 遇到目標和來源是同一個 repo 時直接停下。
- `send-request` 對每份草稿都再問一次。上游已經讓 Owner 看過全文、給過裁決的話，這次確認是重複的。

## Solution

- 新增共用檔 `skills/triage.md`（比照 `skills/unattended-run.md`），定義兩種處理方式：
  - **Self-applied**（`CONTEXT.md`）：沒有 Design decision 的發現，session 直接改、commit，附一行理由，Owner 要推翻就 revert。
  - **Triage**（`CONTEXT.md`，定義放寬）：有 Design decision 的事，每件列出完整內容和建議的裁決，由 Owner 給出 **Apply**、**Grill**、**Request**、**Drop** 其中一個。
- 每個用到的 skill 只說「這裡走 Triage／Self-applied」，以及自己提供哪幾種裁決，不再自己寫一套。
- Request 可以開給自己：放「屬於這個 repo、但晚點再處理」的事。
- 由 Triage 送出的 Request，Owner 在 Triage 那一題已經看過全文並裁決，`send-request` 不再逐份重問。

## User Stories

1. As an Owner, I want every skill that puts items to me for a decision to follow one written process, so that I learn it once and it behaves the same everywhere.
2. As an Owner, I want that process in one shared file, so that changing it is one edit, not four.
3. As an Owner, I want a skill to say only "this goes through Triage" and which verdicts it offers, so that the skill text stays short.
4. As an Owner, I want every item in a Triage laid out in full with a recommended verdict, so that I decide from the content, not from a summary.
5. As an Owner, I want four verdicts — Apply, Grill, Request, Drop — so that every item has exactly one place to go.
6. As an Owner, I want Apply to mean done on the spot, only for a change to this repo that leaves nothing to decide, so that I'm not asked to approve something twice.
7. As an Owner, I want Grill to mean decided on the spot in grill rounds, so that a Design decision is settled while I'm here.
8. As an Owner, I want Request to mean left for later as a Request in the repo it would change, so that nothing I defer is lost.
9. As an Owner, I want Request on an item that is already a Request to keep it open, marked for a grill, so that the old "grill" verdict of a Request's Triage still has a home.
10. As an Owner, I want Drop to record its reason, so that the same item is not raised again for the same reason.
11. As an Owner, I want each skill to say which verdicts it offers, so that a verdict that makes no sense there is never offered.
12. As an Owner, I want findings that hold no Design decision Self-applied, committed with a one-line reason, so that I'm only asked what is mine to decide.
13. As an Owner, I want to overrule any Self-applied change by a revert, so that the session's call is never final.
14. As an Owner, I want the Triage of a Request (from `/next` or by number) to follow the shared process, so that a Request is handled like any other item.
15. As an Owner, I want Specs review's handling of its findings to follow the shared process, so that it stays in step with the others.
16. As an Owner, I want Rule audit's marks to follow the shared process, so that it stays in step with the others.
17. As an Owner, I want Rule audit to keep its own limit of at most four asked items, so that the audit still costs me few answers.
18. As an Owner, I want to file a Request into the repo I'm working in, so that a finding I want to deal with later sits in its issue list, not in a report I'll forget.
19. As an Owner, I want a Request to myself to carry `From:` as this repo and no `## Tried`, so that the body is not padded with sections that make no sense.
20. As an Owner, I want `/send-request` to file to the same repo when I ask by hand, so that the rule is the same whether a skill or I file it.
21. As an Owner, I want a Request coming out of a Triage sent without a second confirmation, since I already saw its full title and body and gave the verdict, so that I answer once.
22. As an Owner, I want `/send-request` used by hand to keep reviewing each draft as now, so that a Request I typed myself is still shown before it goes.
23. As an Owner, I want the glossary's **Triage**, **Self-applied** and **Request** to match this, so that the words I use for "this feature goes through Triage" mean one thing.
24. As an Owner, I want `/next` to keep listing my own Requests among the open Requests, so that deferred findings show up where I already look.

## Implementation Decisions

- **共用檔 `skills/triage.md`**，形式比照 `skills/unattended-run.md`：每個用到的 skill 開頭要求先讀它，之後只寫自己的差異。分兩節：
  - **Self-applied**：改、commit（一個發現或一組相關發現一個 commit），理由一行寫進 commit message 的 body；結尾報告提醒 Owner 每一條都能 revert。
  - **Triage**：每件事列出完整內容（Request 草稿則列標題和全文）和建議的裁決；用 `AskUserQuestion`，一件一題、建議的裁決放第一個選項，一次最多 4 題，多的分批問。一題只放該 skill 提供的裁決。只提供一種裁決的 skill 不發問（`AskUserQuestion` 每題至少要兩個選項），列出內容後直接照那個裁決做。（執行時更正：原文以為一題可以只放一個選項。）
- **四種裁決**：
  - **Apply**：當場做完，只限改這個 repo、而且內容完整、沒有剩下的決定。要改別的 repo（包括在 kit 之外改 kit）的，永遠不能 Apply。
  - **Grill**：照 `grilling` 當場一輪一輪問，決定當場寫進對應的檔案。
  - **Request**：開成 Request，開在它要改的那個 repo（自己的就開給自己）；本來就是 Request 的，保持開著，留言註明要 grill，Owner 之後手動跑 `/grill-with-docs <URL>`。
  - **Drop**：寫下理由，記在該 skill 的報告裡；本來就是 Request 的，照現有規則用 Owner 的理由關掉。
- **各 skill 的對應**：
  - `workflow.md` **Requests** 的 Triage：提供 Apply、Request（＝保持開著、要 grill）、Drop。現有三種裁決的行為不變，只換成共用的名稱和流程。
  - `specs-review`：沒有 Design decision 的走 Self-applied；有的走 Triage，提供 Grill（即現有的 grill 輪）。合併 spec 的固定規則不變。
  - `rule-audit`：keep／trim／delete 的標記走 Self-applied；**ask** 的那些走 Triage，保留「最多 4 條」的上限。
- **Request 開給自己**：
  - `send-request` 第 1 節拿掉「目標和來源是同一個 repo 就停下」。開給自己時，`From:` 寫自己的 `<owner/repo> @ <short sha>`，不寫 `## Tried`（本來就只有目標是 kit 時才寫）。
  - `workflow.md` **Requests** 裡 Request 的定義改成「開在某個 repo、要它改東西的 issue，可能來自別的 repo，也可能來自它自己」。
- **審閱合成一步**：`send-request` 被 Triage 呼叫時，第 3 節的逐份審閱改由 Triage 那一題負責（Owner 已經在那一題看過標題和全文並選了 Request），選了就送，不再重問。Owner 手動跑 `/send-request` 時，照現狀逐份審閱。
- **`CONTEXT.md`**：**Triage** 放寬、新增 **Self-applied**、**Request** 改成可開給自己（已在 grill 時寫好，隨這份 spec 一起 commit）。

## Testing Decisions

- 好的測試只看外部行為：skill 問了什麼、選項有哪些、跑完 repo 和 issue 變成什麼樣，不看措辭。
- **Seam：在 scratchpad 的拋棄式 repo 手動跑**（沿用 `specs-review` 的做法），照這個 worktree 的 skill 檔：
  - `/specs-review`：埋一條過期句子（應該 Self-applied，commit 帶理由）和一個矛盾（應該 Triage：specs-review 只提供 Grill，所以不發 `AskUserQuestion`，列出內容後直接進 grill 輪；執行時更正，原文以為一題可以只放 Grill 加上預設的 Other，但 `AskUserQuestion` 每題至少要兩個選項）。
  - `/rule-audit`：確認 keep／trim／delete 直接 commit，ask 的以 Triage 的格式問，而且不超過 4 題。
  - Request 的 Triage：用一份假的 Request 走一次（不送到真的 repo：只跑到發問那一步，回答後確認它會做的動作），選項是 Apply／Request／Drop。
  - `/send-request` 開給自己：目標是拋棄式 repo 自己（它要有一個可以開 issue 的 origin；沒有的話，只跑到草稿那一步，確認沒有停在「同一個 repo」、`From:` 是自己、沒有 `## Tried`）。
- 再跑 `project.md` 的 Verification 指令。不加自動測試：改的都是 skill 文字，沒有能被測試呼叫的程式碼。

## Out of Scope

- Outcome audit 本身（`outcome-audit` spec，它寫 `After: triage`）。
- 改 `/next` 列出 Requests 的方式：開給自己的 Request 本來就會出現在那裡。
- 改 Rule audit 的四種發現、Specs review 的六種檢查本身。
- probe（`/soak-tune`、`/ux-probe`）的建議：它們只出報告，不走 Triage。

## Further Notes

- Owner 在 grill 時問「為什麼不叫 triage」：原本想另立 **Verdict**，因為 Triage 已經專指 Request 的第一眼看法；但 Request 的 Triage 正好是這個流程的一個實例，放寬 Triage 就少一個詞，`/next` 的用法也不會壞。Verdict 不另立詞條，寫在 Triage 的定義裡。
- 「Request 開給自己」原本放在 `outcome-audit`，移到這份是因為兩者改的是 `workflow.md` 同一節，分開會變成 `Overlaps: high`；而且 Request 這個裁決本來就需要它。
- Owner 偏好統一開成 Request 的理由：不會漏掉、可以放更完整的資訊、可以送給自己。
