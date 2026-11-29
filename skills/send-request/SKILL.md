---
name: send-request
description: File a Request — a GitHub or Gitea issue in another repo or this one asking it to change something, or a Proposal to the kit — after the owner reviews each one.
disable-model-invocation: true
---

A **Request** is a GitHub or Gitea issue filed in a repo, asking it to change something, from another repo or from the repo itself; a **Proposal** is a Request to the kit (`~/.claude/kit`), brought back from the repo where it was tried first. The target repo's Triage decides what happens to it (the **Requests** section of `workflow.md`). This skill drafts, shows the owner, and sends only what the owner agreed to; it changes no file in either repo.

**Input**: the target (`owner/repo` on GitHub, `https://<host>/<owner>/<repo>` on a Gitea, `kit`, or `this` for this repo) and what to ask, in the owner's words (in chat or as the argument), or draft files from `generate-kit-proposal` (target: the kit).

## 1. Repos

Owner/repo of a checkout: `git -C <dir> remote get-url origin | sed -E 's#\.git$##; s#.*[:/]([^/:]+/[^/:]+)$#\1#'`.

1. **Target**: the owner/repo given; `kit` means the kit's origin, `this` this repo's. No origin for either: stop and say so.
2. **Channel**: the target's, by the **Channel** rule in the **Requests** section of `workflow.md`, applied to the target's host instead of this repo's origin, so a **Gitea** target is sent with `tea` and a GitHub one with `gh`. Every command below has a form for each.
   - GitHub: `gh repo view <target> --json nameWithOwner`.
   - Gitea: `tea logins list` must show a login whose URL is that host; use its name as `<login>` and `<owner>/<repo>` as `<slug>`. None: stop and hand the owner the login commands that rule gives. Then `tea issues list -r <slug> -l <login> --state open --limit 1`.

   On failure (CLI not installed, not logged in, offline, no access) stop and show the output.
3. **From**: the source repo's owner/repo (no origin: the directory name of `git rev-parse --show-toplevel`) and `git rev-parse --short HEAD`.

## 2. Draft

One idea per Request, so each is applied or dropped on its own. A draft from `generate-kit-proposal` is already in this shape; check it against the format and fix what is off.

Title: one line saying what the target should change. Body:

```
From: <owner/repo> @ <short sha>

## What

<what the target should change>

## Why

<what the source repo ran into, and why it needs this from the target>

## Touches

<the target's files or areas it would change, as far as the source can tell>

## Tried

<kit only: the rule, skill or hook as it stands in the source repo, quoted verbatim with its path; how it was used there, since when, and how it went>
```

- `## Tried` only when the target is the kit and From is another repo; leave it out otherwise.
- Body in Traditional Chinese; the headings and `CONTEXT.md` terms stay in English. The title in the reply language.
- **Why** and **Tried** hold only what the source repo shows (commit messages, the text, `git log -S'<text>'` for since when) or what the owner said. Anything else is a `TODO(owner): <the question>` line, never a guess.
- **Touches**, for the kit: a lesson from a repo's `project.md` usually lands in `templates/workflow.md`, and one that is really a per-repo value in `templates/project.md` as a new field.
- **Duplicate**: `gh issue list -R <target> --state open --limit 200 --json number,title,body`; Gitea: `tea issues list -r <slug> -l <login> --state open --limit 200 -o json -f index,title,body`. A draft that asks what one of them asks is marked `duplicate of #<n>`.

Done when: every idea is one draft with every field filled or marked `TODO(owner)`.

## 3. Review

Show the owner each draft in full — title and body exactly as they would be sent — then `AskUserQuestion` per draft (up to four per call):

- A plain draft: **send** / **edit** / **drop**.
- A draft with `TODO(owner)` lines: ask those questions in chat, as open questions; the answers replace them. Then as a plain draft.
- A duplicate: show the existing Request beside it; **comment its Why on #<n>** (prefixed by its `From:` line) / **drop**.

Edit: apply the owner's change, show it again, ask again. Nothing is sent without a send or comment answer to that exact text.

From a Triage (`~/.claude/kit/skills/triage.md`): a draft the Triage question laid out in full, with no `TODO(owner)` line and not a duplicate, was reviewed there: the owner's pick of Request is its send answer, so send it as shown without asking again. Any other draft is reviewed as above.

Done when: every draft is sent, commented, or dropped.

## 4. Send

Write each body to a file under the session's scratchpad directory, then:

- send: `gh issue create -R <target> --title '<title>' --body-file <file>`; Gitea: `tea issues create -r <slug> -l <login> -t '<title>' --description-file <file>`
- comment: `gh issue comment <n> -R <target> --body-file <file>`; Gitea: `tea comments <n> -r <slug> -l <login> -d "$(cat <file>)"`

Report each URL `gh` or `tea` prints. A spec in the source repo that waits on it can now say `After: <target>#<n>`.
