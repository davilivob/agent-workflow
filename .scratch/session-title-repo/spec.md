Status: ready-for-agent
Merge: auto
Plan: no
Execute: inline

# session-title-repo

決定來自 2026-12-17 的 grill。

## Problem Statement

**Lead session** 會 **Dispatch** 到很多 repo，一台機器上常同時開著十幾個 session、分散在好幾個 repo。現行的 **Session title** `[<Device code>] <Phase> · <topic>` 不寫 repo：沒有 slug 的工作（audit、chat）只看 title 分不出是哪個 repo，例如兩個 `[studio] audit · rule-audit`。桌面 sidebar 可以照資料夾分組，但跨機器的清單（Remote Control）不一定看得到資料夾。

Lead session 自己的工作（看 **Overview**、等 owner 挑、Dispatch、轉達回報）在現有的 **Phase** 裡沒有對應值，只能勉強歸成 `chat` 或 `next`。

## Solution

Session title 改成 `[<Device code>] <repo> · <Phase> · <topic>`，例如 `[studio] agent-workflow · sdd · session-title-repo`。

- **Device code 照舊每台都掛**，包括主力機。沒有前綴的 title 代表 agent 還沒設、或設不了（app 自動產生的、沒有 `set_session_title` 的、雲端的），不代表某一台機器。
- **repo** 是這件工作屬於的 repo 的短名：主 repo 的資料夾名。SessionStart 的開場多一行 `Repo: <name>` 當預設值；session 到別的 repo 工作時，title 改寫那個 repo。
- **新增 Phase `lead`**：Lead session 調度時用。Lead 親自下場做某件事時，Phase 改成那件事的 Phase。
- `Cleared` 與 `/drain` 的進度 title 也帶 repo：`[<Device code>] <repo> · Cleared`、`[<Device code>] <repo> · batch · <done>/<total> · <slugs in flight>`。
- **Dispatched session** 不另外標記：它照所做的工作取 Phase。

## User Stories

1. As an owner, I want every Session title to name its repo, so that I can tell from any session list which repo a session works in.
2. As an owner, I want two audits running in different repos to have different titles, so that I open the one I mean.
3. As an owner, I want the Device code on every device's titles, the main one included, so that a title without one means "not set yet", never "the main device".
4. As an owner, I want a Lead session's title to say `lead` while it shows the Overview, waits for my pick and dispatches, so that I tell the conducting session from the working ones.
5. As an owner, I want a Lead session that starts doing a piece of work itself to switch to that work's Phase and repo, so that its title says what it is doing now.
6. As an owner, I want a session in a worktree to show the main repo's name, not the worktree directory's, so that the name is one I recognise.
7. As an owner, I want a session outside any git repo to show its folder's name, so that the title is never missing its repo part.
8. As an owner, I want `Cleared` titles to name the repo, so that a cleared session in a list still shows where it is.
9. As an owner, I want a Batch run's progress title to name the repo, so that two runs on one device are told apart.
10. As an agent, I want the repo name given to me at session start as a `Repo:` line beside `Device:`, so that I do not work it out myself and get worktrees wrong.
11. As an agent, I want the Session title reminders to show the new format, so that I do not fall back to the old one.
12. As an owner, I want a dispatched session to look like any other session doing that work, so that the list stays short.

## Implementation Decisions

- **repo 短名**：由 Session title 模組從 session 的工作目錄算出：取 git common dir（`git rev-parse --git-common-dir`）所在的資料夾名，所以 worktree 裡得到的是主 repo 的名字。不在 git repo 裡、或 git 失敗時，用工作目錄本身的資料夾名。暫不提供每個 repo 自訂短名；哪個名字真的太長，之後再加 `project.md` 的 `Short:` 當覆寫。
- **SessionStart 開場**：依序 `Device: <code>`、`Repo: <name>`、Session title 那行。TITLE 與 CLEARED 兩段提示改用新格式。每則訊息都會說的提示，在 Phase 與 topic 之外，也涵蓋換了 repo 的情況。
- **`global.md`**：Session title 那條改成新格式與新範例；說明 repo 從哪來（`Repo:` 那行，或這件工作現在屬於的 repo）；Phase 清單加入 `lead` 並說明何時用；`Cleared` 改成 `[<Device code>] <repo> · Cleared`。
- **`CONTEXT.md`**：**Session title** 改成新格式（隨這份 spec 一起 commit）。**Phase** 不用改：它指向 `global.md` 的清單。
- **`/drain`**：進度 title 改成 `[<Device code>] <repo> · batch · <done>/<total> · <slugs in flight>`。
- **Lead session 開場**：告訴 Lead session 怎麼開場的地方（它的開場 context 或 `overview` skill）說明 Phase 設為 `lead`。
- 只設 Phase 的 skill（`audit`、`review`、`probe`）不用改：格式來自 `global.md`。

## Testing Decisions

- 只用一個 seam，沿用現有的：Session title 測試透過 `drift` 跑 SessionStart 與 prompt hook，讀它們的輸出。只檢查外部行為，也就是 agent 收到的那幾行。
- 新增案例：repo 主 checkout 裡，`Repo:` 是 repo 的資料夾名；它的 worktree 裡，仍是主 repo 的名字；git 之外，是資料夾名；TITLE 與 CLEARED 兩行含 `<repo>`；prompt 提示提到 repo。
- 規則文字（`global.md`、`drain`）由 `code-review` 對照這份 spec 讀過，和其他規則變更一樣。

## Out of Scope

- 每個 repo 自訂短名（`project.md` 的 `Short:`）。
- Dispatched session 的任何標記。
- 由 hook 直接設定 title：2026-10-24 測過，桌面 app 不理會 hook 設的 title。
- 改名已經開著的 session：各自在下一次改 title 時套用新格式。

## Further Notes

- grill 最後一輪沒有問 `Merge:`，先填預設 `auto`，owner 可以改。
