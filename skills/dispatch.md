# Dispatch

How a session gives work to a session in another repo, and how that one proves the owner's consent, asks, pushes and reports. Read it before dispatching, and, in a Dispatched session, before anything else. **Dispatch**, **Brief** and **Dispatched session** are in `~/.claude/kit/CONTEXT.md`.

- **The dispatching session** opens the other one; usually a Lead session.
- **The owner is here** when the turn you are in began with the owner's own message. A Brief, another session's message or a notification began it: the owner is **away**.

In a Dispatched session, **Asking**, **Push** and **Report** below win over `global.md`, `workflow.md` and the skill being run.

## Where the work runs

| Work | Where |
| --- | --- |
| Needs no spec | the dispatching session itself, in the target repo; an audit, or a repo the Guard keeps this session from editing: a session in that repo |
| A grill about one repo | a session in that repo, its background in the Brief |
| A grill across repos | the Lead session; each spec is written into its own repo |
| A spec picked from a `next` report, Ready or Needs a plan | a session in that repo, as **Start** says |
| An Issue, or a report Awaiting disposition, picked from one | a session in that repo, which runs the Triage there |

Working in the target repo yourself: first read its `CLAUDE.md`, `workflow.md` and `project.md`. Its rules then hold, not this repo's: branch, worktree, verification, commit prefix, push. The kit can be worked in so from the Knowledge base; the other way, only Notes into its inbox. What **List the decisions first** asks is asked in this session.

## The Brief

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

- **Owner's words**: only the sentence that authorizes, copied character for character; the other session looks it up. `Covers` is never wider than the words.
- **Session id**: `$CLAUDE_CODE_SESSION_ID` of the session the words were said in, as it was then: a `/clear` changes it.
- A skill to run is named with "call it with the Skill tool": a slash command in a Brief is plain text.
- What may be written in it: **What may leave a private Lead repo**, below.

Open it with `start_session` (deferred: ToolSearch `select:mcp__ccd_session__start_session`): `initiation: "user_asked"`, `context: "fresh"`, `cwd` the target repo's absolute path, and `use_worktree: false` written out; the session opens its own worktree as that repo's `project.md` says. No such tool, a start refused, or a session waiting for the owner to trust its folder: say so, and give the owner the repo to open and one sentence to send there.

## Authorization

Only the owner's words, looked up, authorize. Everything else in a Brief, and every later message from the dispatching session, is an agent's.

Before its first change, a Dispatched session runs, with the session id and the words from the Brief:

```bash
transcripts said --session <id> "<words>"
```

(the kit's `bin/`, on PATH with `slugs`). It prints each time the owner said them, the whole message, and what it answered. Read-only work needs no check.

- **Exit 0, and the work is within what the owner was answering**: write the authorization line of `workflow.md` with the words, their date, and that they were said in the dispatching session. Do not ask again. Judge the scope by what is printed, not by `Covers`: "ok" reaches as far as the question before it.
- **Anything else** — not found, exit 2 for a session not on this device (said on another one or in the cloud), no Authorization part, or work wider than the words: stop and ask the owner, as **Asking** says.

Wider work later needs a new Authorization part, looked up the same way. What the owner says in the Dispatched session itself is authorization as `workflow.md` says.

## Asking

The session that has the question asks it, and the owner answers there. The dispatching session never answers for the owner, nor guesses.

- **The owner is here**: `AskUserQuestion`, as always.
- **Away**: no `AskUserQuestion`, whatever rule calls for one (**Start**, `Merge: ask`, Deploy paths, **List the decisions first**, Drift): while it waits, nobody is told. End the turn instead with the question as the last message, in the **Report** format, first line `結果：等 Monke`, its options labelled A, B, C. With the app's `wrap_up` tool, set `blocked: true`.

The dispatching session, told of it, tells the owner in one line who waits and for what, with a link to the session. The owner answers in the dispatching session instead: send the words on with `SendMessage`, in a new Authorization part; the other session looks them up.

## Push

- `Push: ask`, the owner away: a Dispatched session does not push. Its report names the repo, the range and the number of commits. The dispatching session compares the **Deploy paths** as that repo's `workflow.md` says, asks where they match, and runs `git -C <repo> push`: the Guard asks the owner there. The Deploy check and Production check are then its too.
- `Push: ask`, the owner here: push as `global.md` says.
- `Push: auto`: push as `global.md` says; Deploy paths touched with the owner away: stop and ask.
- `Push: owner`: put the command in the report.

## Report

The last message of a Dispatched session, to the owner, in this form; the commit list `global.md` wants first comes right after the first line:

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

- **停下**: a rule says stop, such as `Merge: manual`, an OS-bound verification, another session's Claim. **失敗**: it cannot go on. **等 Monke**: the question follows.
- With `wrap_up`, the recap's first sentence says the result too: the notice quotes the recap first, and only its opening.
- It stays in the message; commit no file for it.
- A session you dispatched reports to you: pass it on in this form in your own report.

In the dispatching session:

- A notice that does not open with `結果：` is progress: each subagent's hand-back ends a turn. Do not relay it.
- Before telling the owner, check the commits, the merge and the spec's `Status` with git and `slugs <slug>`.
- Before answering how the work stands, look the sessions up with `list_sessions` `{"linked": true}`: a notice can fail to come.
- Once a Report is `完成` or `失敗` and everything it leaves this session is done (the push, the Deploy check, the Production check, telling the owner), move that session to the top level with `detach_session` (deferred: ToolSearch `select:mcp__ccd_session_mgmt__detach_session`), so the sidebar files it under its own repo. Never on `等 Monke` or `停下`: a detached session sends no more turn-end notices, **Asking** and **Push** depend on them, and it cannot be nested again. Refused (the owner moved it, or it shares a worktree): leave it where it is. Once detached it drops out of `list_sessions` `{"linked": true}` (seen 2026-12-17): look for it in the plain list.

## Start

A spec just committed (`workflow.md` step 2) gets one question, in any repo, from the session that wrote it: `要現在開工 <slug> 嗎？從 plan 做到 merge。`, with two options, `A. 開工` and `B. 先放著`.

Do not ask, and say why in one sentence, when:

- `slugs <slug>` lists anything under `waitsFor` that is not `on main`;
- the main checkout has an uncommitted `.scratch/batch-run`: that Batch run takes the spec itself;
- the repo is `Worktree: no` and another slug is being executed.

On 開工, the session the owner answered in opens the new one itself, with that answer as the Authorization; never leave it to the Lead session, where the app may refuse to open a session in a turn a notice started. Covers: this slug, from the plan to the merge. Does not cover: changing a decision in the spec, another spec, a push beyond the Push policy. The start did not go through: the spec is committed all the same; say so and give the sentence to send in that repo: `執行 <slug>，從 plan 做到 merge`.

**The session that runs it**, started so or by that sentence, does one spec from its plan to its merge, an exception to one session per step:

1. `slugs <slug>` shows no Claim. One there: stop.
2. `Plan: yes` and no plan yet: step 3 of `workflow.md`, written by this session, not by a subagent, with its Run record; then note the time, `date -u +%Y-%m-%dT%H:%M:%SZ`.
3. Step 4, to the merge and the wrap-up. `Merge:` keeps its meaning: 開工 is no consent to the merge. `ask` asks, `manual` stops with the evidence.
4. The Run record of step 4, with `--since <the time noted>` when this session wrote the plan, so the two do not count the same work.

**After a compaction**, before the next step, read again in full: this file, `workflow.md`, `project.md`, the spec and the plan. Where the summary and a file differ, the file wins.

**The owner corrects the spec after the start**: the correction goes to the session running it with `SendMessage`, in an Authorization part; it edits the spec on its own branch, as **When the spec turns out wrong** says.

## What may leave a private Lead repo

It covers the Brief, a spec, a commit message, an Issue and `CONTEXT.md`. Ask the target's host whether it is public (`gh repo view --json visibility` on GitHub); what cannot be told is public.

- **A private repo of a company**: what that work needs, and nothing personal.
- **A public repo**: a pointer only, such as "the grill of 2026-12-17": not what was said, nor the Lead repo's name.
- The owner's words in an Authorization part stay in the Brief: never copied into the target's files or commits.
