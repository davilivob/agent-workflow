Status: ready-for-agent
Merge: ask
Plan: no
Execute: inline
Issue: #42
Overlaps: hook-modules — low: 兩邊都改 `setup.sh`、`README.md` 與 `project.md` 的 Verification command，但這裡只在 `setup.sh` 的 PATH 提示、README 的指令清單與驗證指令末尾各加一項，不碰 hook 安裝的段落；後併的一方把兩邊的新增都留下即可，解完照常跑 Verification command。

# channel-command

## Problem Statement

一個 repo 的 Issue 透過它的 **Channel** 讀寫：origin 在 `github.com` 用 `gh`，其他 host（自架 Gitea）用 `tea`。現在每個呼叫點都把兩套指令成對寫出，並各自重述兩者的差異：`number`／`createdAt` 對 `index`／`created`、`-R` 對 `-r … -l …`、關單一步對兩步（先留言再關）、`CLOSED` 對 `closed`，還有「失敗就是 Unknown」。這些散在 `workflow.md`（cross-repo `After:`、Continue 的 Issues 組、Channel 定義、Triage 的 Issue 與 Drop）、`send-issue`（Channel、Duplicate、Send）與 `triage.md`（Previous report）。

2026-12-10 的 `/arch-audit` 指出：同一條規則跨 3 到 4 個檔修過五次（`1950240`、`68a3efa`、`dccc2f7`、`e7360f4`、`9624c87`），多數是旗標或欄位打錯；這一塊沒有任何測試，agent 每次照字手打。

## Solution

新增 kit 的 `channel` 指令（`bin/`，與 `drift`、`run-record`、`transcripts` 一起在 PATH 上），把「判斷 Channel、找 `tea` 的 login、列出、讀 state、確認可存取、開單、留言、關單、失敗回 Unknown」集中在這一支裡，並有測試。

規則留在文字，細節交給程式：`workflow.md` **Issues** 一節保留 Channel 的定義（依 host 選 `gh` 或 `tea`、只用一個不互相退回、失敗是 Unknown、沒有相符 login 時把登入指令交給 Owner），並說它由 `channel` 實作；每個呼叫點只寫要做的操作，例如 `channel list`。兩套旗標、欄位名稱與 Gitea 的兩步關單只存在於程式與它的測試。

## User Stories

1. As an Owner, I want every Issue read or written through one command, so that a fix to a flag lands once instead of in three or four files.
2. As an Owner, I want the Channel rule itself still written in `workflow.md`, so that I can read what the agent does without opening code.
3. As an Owner, I want the `gh` and `tea` flags written only in the command and its tests, so that the prose cannot drift from what actually runs.
4. As an Owner, I want the command tested with fake `gh` and `tea`, so that a wrong flag or field name fails a test instead of a session.
5. As an agent, I want `channel list` to give the same JSON fields on GitHub and Gitea, so that Continue's Issues group is built the same way on both.
6. As an agent, I want `channel list` to return number, creation time, title and body of each open Issue, so that Continue can print its number, date, `From:` and the first sentence of `## What`, and `send-issue` can check for duplicates.
7. As an agent, I want `channel list` to take a limit, defaulting to 200, so that the Triage's Previous report can raise it when a listing comes back full.
8. As an agent, I want `channel state <n>` to print `open` or `closed`, so that a cross-repo `After:` reads the same word on both hosts.
9. As an agent, I want `channel check` to confirm the target repo is reachable, so that `send-issue` step 2 is one command on both hosts.
10. As an agent, I want `channel create` to open an Issue from a title and a body file and print its URL, so that `send-issue` reports the link on both hosts.
11. As an agent, I want `channel comment <n>` to take a body file and print the URL when the CLI gives one, so that the Triage's Issue verdict and `send-issue`'s duplicate comment need no quoting of the body on the command line.
12. As an agent, I want `channel close <n>` to take the reason as a body file and do the comment-then-close on Gitea itself, so that Drop is one command on both hosts.
13. As an agent, I want `--repo` to default to this repo's origin, so that the common case needs no argument.
14. As an agent, I want `--repo <owner/repo>` to mean that repo on this repo's host, so that a cross-repo `After:` and the Triage's Previous report keep reading through this repo's Channel.
15. As an agent, I want `--repo <host>/<owner>/<repo>` (or an origin URL) to name the host explicitly, so that `send-issue` files to the target's Channel, not this repo's.
16. As an Owner, I want every failure — CLI not installed, not logged in, no matching `tea` login, offline, no access, no origin — reported as Unknown with its reason, so that a failure is never read as an empty list or a closed Issue.
17. As an Owner, I want a missing `tea` login to come with "install tea" and the `tea login add --name <host> --url https://<host> --token <token>` line, so that I know exactly what to type.
18. As an Owner, I want Unknown to be a distinct exit code from a usage error, so that the agent can tell "the device cannot reach it" from "the agent called it wrong".
19. As an Owner, I want a missing `channel` command (the kit's `bin/` not on PATH) to count as Unknown like a missing `gh`, so that no fallback to hand-typed flags creeps back.
20. As an Owner, I want `send-issue` to keep showing me the full title and body and waiting for my answer before sending, so that moving the send into a command does not skip my review.
21. As an Owner, I want the `CONTEXT.md` **Channel** entry to say the rule is implemented by the `channel` command, so that every repo's session knows where to look.
22. As an Owner, I want the command to work from zsh, bash, Git Bash, PowerShell and cmd, so that Windows devices run it as they run `run-record`.
23. As an Owner, I want `setup.sh`'s PATH reminder and the README to name `channel` with the other commands, so that a new device knows it exists.
24. As an Owner, I want repos synced from the template to get the shorter text through `/sync-workflow` as usual, so that no repo needs anything installed beyond the kit's `bin/` on PATH, which `run-record` already needs.


## Implementation Decisions

- **一支指令 `channel`**：node，與 `run-record`、`transcripts` 並排，入口同樣是一個 `sh` 檔與一個 `.cmd` 檔。名稱取自 `CONTEXT.md` 的 **Channel**。
- **子命令**（每個都收 `--repo`）：
  - `list [--limit <n>]`：開著的 Issue，輸出 JSON 陣列 `{number, createdAt, title, body}`；Gitea 的 `index`／`created` 在指令內換成這兩個名字。`--limit` 預設 200。
  - `state <n>`：印 `open` 或 `closed`。
  - `check`：repo 存取得到就 exit 0（GitHub：看得到該 repo；Gitea：有相符的 login，且列得出該 repo 的 issue）。
  - `create --title <t> --body-file <f>`：印新 Issue 的 URL。
  - `comment <n> --body-file <f>`：CLI 有給 URL 就印出。
  - `close <n> --body-file <f>`：GitHub 一次呼叫帶留言關單；Gitea 先留言再關。
  - body 檔由指令自己讀，CLI 要的是參數時（`tea comments`）由指令傳入，prose 不再需要 `"$(cat <file>)"`。
- **`--repo`**：省略 → 本 repo 的 origin（沒有 origin → Unknown）。`<owner>/<repo>` → 本 repo origin 的 host 上的那個 repo（即本 repo 的 Channel，與 `After:`、Previous report 現在的寫法一致）。`<host>/<owner>/<repo>` 或完整的 origin URL → 那個 host。host 是 `github.com` 走 `gh`，其他 host 走 `tea`，`<login>` 取 `tea logins list` 中 URL 是該 host 的那一個。永不退回另一個 CLI。
  - `send-issue` 傳入帶 host 的 target：`kit` 與 `this` 取自各自的 origin；Owner 給的 owner/repo 在本 repo 的 host 上，除非 Owner 指名 host。（現行文字只說「the target's host」，沒說裸的 owner/repo 怎麼得到 host；這裡定為本 repo 的 host。）
- **輸出與 exit code**：結果印在 stdout，成功 exit 0。Unknown：exit 1，stderr 印 `Unknown: <原因>` 與 CLI 自己的錯誤輸出；沒有相符的 `tea` login 時，再附「install tea」與 `tea login add --name <host> --url https://<host> --token <token>`（`--insecure` 只在 Owner 說憑證不受信任時加，與現在相同）。用法錯誤：exit 2。
- **文字的改動**：
  - `workflow.md` **Issues**：**Channel** 一段保留規則（依 host 決定、只用一個不退回另一個、Unknown、token 由 Owner 輸入），並說由 `channel` 實作；`tea login add` 的指令文字改由指令輸出。Triage 的 **Issue** 裁決改成 `channel comment <n> --body-file <file>`，**Drop** 改成以 Owner 的理由 `channel close <n> --body-file <file>`。
  - `workflow.md` 的跨 repo `After:`：`channel state <n> --repo <owner/repo>`；`closed` 才算在 `main`，失敗是 Unknown，永不當成 closed。
  - `workflow.md` Continue 的 **Issues** 組：`channel list`；失敗是 Unknown，永不當成空的，並轉述 Unknown 的輸出（含登入指令）。
  - `send-issue`：第 2 步改成 `channel check --repo <target>`，保留「失敗是這台裝置的問題」那段；Duplicate 改成 `channel list --repo <target>`；Send 改成 `channel create` 與 `channel comment`。Review 一步不變。
  - `triage.md` **Previous report**：列出改成 `channel list --repo <owner/repo>`，回來滿額就調高 `--limit`；`-R`／`-r` 的字樣拿掉。
  - `CONTEXT.md` **Channel**：加一句，由 `channel` 指令實作。
  - `setup.sh` 的 PATH 提示與 `README.md` 的指令清單：加上 `channel`。
  - `project.md` 的 Verification command：加上新測試（若 hook-modules 已先併入、改成 `node --test tests/`，則不必加）。
- **不收進指令**：Deploy check 的 `gh run …` 與 `sync-workflow` 的 `gh api user`（都不讀寫 Issue）；`send-issue` 與 `sync-workflow` 解析 owner/repo 的 `sed`（不屬 Channel，兩份相同、從未分歧）；`send-issue` 與 Owner 的 Review（CLI 不能呼叫 `AskUserQuestion`）。
- **找不到 `channel` 指令**（kit 的 `bin/` 不在 PATH）：與 `gh` 沒裝一樣算 Unknown，不另設退路。

## Testing Decisions

- 只有一個 seam：`channel` 的行程。測試把假的 `gh`、`tea`（node 腳本加 `.cmd`，比照 `.scratch/request-watch/plan.md`）放在 PATH 最前面，由 fixture 驅動，只檢查 stdout、stderr 與 exit code，不測內部。假 CLI 記下收到的參數，讓測試能斷言每個 CLI 收到的確切旗標。
- 案例：每個子命令在 GitHub 與 Gitea 各一次；`list` 的欄位對應；`state` 把 `CLOSED`／`closed` 都印成 `closed`；Gitea 的 `close` 先留言再關；`--repo` 三種寫法與省略；沒有 origin；host 沒有相符的 `tea` login（Unknown 並附登入指令）；CLI 沒裝；CLI 失敗；用法錯誤 exit 2。
- 前例：`tests/run-record.test.cjs`、`tests/transcripts.test.cjs`（每支指令一個 node 測試，透過指令的行程跑）。
- 手動驗證，在 session scratchpad 下的一次性 repo：`channel list`、`channel state` 對本 repo（GitHub）與 `gitea.2enter.art` 上的一個 repo（這台的 `tea` 0.16.0 login）各跑一次；`channel check` 對一個沒有 login 的 host 跑一次。輸出留作證據。`create`／`comment`／`close` 不對真的 host 跑。
- 手動跑 `send-issue` 到對本 repo 的 Duplicate 檢查為止，不送出。

## Out of Scope

- Deploy check 支援 Gitea Actions。
- 把解析 owner/repo 的 `sed` 收進 `channel`。
- 跨 GitHub 與 Gitea 的 `After:`（仍只走本 repo 的 Channel，見 ADR 0001 的修正段落）。
- Continue 其他群組做成程式（#43）。
- #42 Touches 列的 `skills/generate-kit-proposal`：已於 `2eb1298` 刪除。

## Further Notes

- 2026-12-14 由 #42 grill 而來。Owner 的決定：做成指令，而非只在文字裡放一張對照表；規則留在 `workflow.md`，旗標只在程式裡；`Merge: ask`，因為 `workflow.md` 是每個 repo 都會同步的 Template。
- #42 的開放問題「template repo 讀不讀得到 kit 的 `bin/`」：已經讀得到 — `workflow.md` 本來就從那裡跑 `run-record`，`setup.sh` 也提醒每台裝置把它加進 PATH。
