---
name: send-issue
description: File an Issue — a GitHub or Gitea issue asking a repo, this one included, to change something — or a Proposal to the kit. Use when the owner asks to file one, or when something is set aside for later (workflow.md, "Later" lands in the same turn).
---

An **Issue** is a GitHub or Gitea issue filed in a repo, asking it to change something, from another repo or from the repo itself (anything the owner set aside for later); a **Proposal** is an Issue to the kit (`~/.claude/kit`), brought back from the repo where it was tried first. (Also in `workflow.md` **Issues** and the kit glossary on purpose: this skill runs on the agent's own call too.) The target repo's Triage decides what happens to it (the **Issues** section of `workflow.md`). This skill drafts, shows the owner, and sends only what the owner agreed to; it changes no file in either repo. The owner runs it as `/send-issue`, or the agent invokes it itself; either way each draft is reviewed as section 3 says.

**Input**: the target (`owner/repo` on GitHub, `https://<host>/<owner>/<repo>` on a Gitea, `kit`, or `this` for this repo) and what to ask, in the owner's words (in chat or as the argument), or draft files from `generate-kit-proposal` (target: the kit). With no target given, pick the repo the change would land in: usually this one; the kit for a lesson about the workflow itself, which makes it a Proposal.

## 1. Repos

Owner/repo of a checkout: `git -C <dir> remote get-url origin | sed -E 's#\.git$##; s#.*[:/]([^/:]+/[^/:]+)$#\1#'`.

1. **Target**: the owner/repo given; `kit` means the kit's origin, `this` this repo's. No origin for either: stop and say so.
2. **Channel**: the target's, by the **Channel** rule in the **Issues** section of `workflow.md`, applied to the target's host instead of this repo's origin, so a **Gitea** target is sent with `tea` and a GitHub one with `gh`. Every command below has a form for each.
   - GitHub: `gh repo view <target> --json nameWithOwner`.
   - Gitea: `tea logins list` must show a login whose URL is that host; use its name as `<login>` and `<owner>/<repo>` as `<slug>`. None: hand the owner the login commands that rule gives, and go on once they are run. Then `tea issues list -r <slug> -l <login> --state open --limit 1`.

   A failure (CLI not installed, not logged in, offline, no access) is a problem with this device: show the output, find the cause and fix it first; a command only the owner can type (`gh auth login`, a token, an install needing their password) is handed to them, and once it is run, check again and go on as usual. There is no fallback: never save the draft to a local file or commit it instead.
3. **From**: the source repo's owner/repo (no origin: the directory name of `git rev-parse --show-toplevel`) and `git rev-parse --short HEAD`. For an Issue to this repo, that is the target itself.

## 2. Draft

One idea per Issue, so each is applied or dropped on its own. A draft from `generate-kit-proposal` is already in this shape; check it against the format and fix what is off.

Title: one line saying what the target should change. Body:

```
From: <owner/repo> @ <short sha>

## What

<what the target should change>

## Why

<what the source repo ran into, and why it needs this from the target; for a branch set aside mid-discussion, the conversation's context: what was being discussed and what was already decided>

## Touches

<the target's files or areas it would change, as far as the source can tell>

## Open questions

<to be grilled only: the decisions still open, one per line>

## Tried

<kit only: the rule, skill or hook as it stands in the source repo, quoted verbatim with its path; how it was used there, since when, and how it went>
```

- `## Tried` only when the target is the kit and From is another repo; leave it out otherwise, an Issue to this repo included.
- `## Open questions` only when the Issue is left to be grilled, so a later `/grill-with-docs <its URL>` can pick it up without the lost chat; leave it out otherwise.
- Body in Traditional Chinese; the headings and `CONTEXT.md` terms stay in English. The title in the reply language.
- **Why** and **Tried** hold only what the source repo shows (commit messages, the text, `git log -S'<text>'` for since when) or what the owner said. Anything else is a `TODO(owner): <the question>` line, never a guess.
- **Touches**, for the kit: a lesson from a repo's `project.md` usually lands in `templates/workflow.md`, and one that is really a per-repo value in `templates/project.md` as a new field.
- **Duplicate**: `gh issue list -R <target> --state open --limit 200 --json number,title,body`; Gitea: `tea issues list -r <slug> -l <login> --state open --limit 200 -o json -f index,title,body`. A draft that asks what one of them asks is marked `duplicate of #<n>`.

Done when: every idea is one draft with every field filled or marked `TODO(owner)`.

## 3. Review

Show the owner each draft in full — title and body exactly as they would be sent — then `AskUserQuestion`, one question per draft (up to four per call), whether the owner ran this skill or the agent invoked it:

- A plain draft: **send** / **edit** / **drop**.
- A draft with `TODO(owner)` lines: ask those questions in chat, as open questions; the answers replace them. Then as a plain draft.
- A duplicate: show the existing Issue beside it; **comment its Why on #<n>** (prefixed by its `From:` line) / **drop**.

Edit: apply the owner's change, show it again, ask again. Nothing is sent without a send or comment answer to that exact text.

From a Triage (`~/.claude/kit/skills/triage.md`): a draft the Triage question laid out in full, with no `TODO(owner)` line and not a duplicate, was reviewed there: the owner's pick of Issue is its send answer, so send it as shown without asking again. Any other draft is reviewed as above.

Done when: every draft is sent, commented, or dropped.

## 4. Send

Write each body to a file under the session's scratchpad directory, then:

- send: `gh issue create -R <target> --title '<title>' --body-file <file>`; Gitea: `tea issues create -r <slug> -l <login> -t '<title>' --description-file <file>`
- comment: `gh issue comment <n> -R <target> --body-file <file>`; Gitea: `tea comments <n> -r <slug> -l <login> -d "$(cat <file>)"`

Report each URL `gh` or `tea` prints. A spec in the source repo that waits on it can now say `After: <target>#<n>`.
