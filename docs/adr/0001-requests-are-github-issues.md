# Requests, Proposals included, are GitHub issues

A Proposal used to be a file committed straight onto the kit's `main` in `inbox/`. Every one moved the kit's `HEAD` on one device only, so devices' kits drifted apart and every project's next `/sync-workflow` produced a commit. Cross-repo requests between project repos needed a channel too. We made every cross-repo request, Proposals included, a GitHub issue in the repo it asks to change, and retired the Inbox, so filing one never commits anything anywhere.

## Considered Options

- **Keep the Inbox, add an inbox to every repo**: works offline and needs no `gh`, but each request stays a commit on someone's `main`, the very source of cross-device conflicts.
- **A central dispatcher repo** (or the kit as one): one place to look, but it duplicates what each repo's own issues already hold, and a dependency would point at the dispatcher instead of the repo that does the work.

## Consequences

- Filing or reading a Request needs network access and an authenticated `gh`, or `tea` on a Gitea; when it is unavailable, Continue shows the Requests group as Unknown, never as empty.
- The kit now depends on GitHub for its own change intake; moving the kit off GitHub means bringing this back.

## Amendment 2026-11-14: Gitea targets

A repo hosted on a self-hosted Gitea (the owner's company repos) is the same rule on another host. `/send-request` files the Request there with `tea`, and the reading side was extended too: each repo has a **Channel**, `tea` when its origin is not on `github.com`, and Continue's Requests group, Triage's Drop and a cross-repo `After:` all go through it (`workflow.md`, **Requests**). The Deploy check's `gh run …` still supports only GitHub Actions. The Request watch, which also read through `gh`, was removed in `remove-request-watch`.

## Amendment 2026-11-29: Request renamed Issue

The term Request is now **Issue**, and `/send-request` is `/send-issue`, which the agent may also invoke itself. Much of what is filed is now a branch the owner set aside to grill later, an Issue to the repo itself, which asks nobody for anything; and it is what the owner used git issues for before working with agents. Renaming only the skill would leave the name and the term apart, so the whole term changed: Continue's group, Triage's verdict and a spec's `Issue: #<n>` line with it. **Proposal** stays, now an Issue to the kit. Filing still commits nothing: an Issue that cannot be sent is a problem with the device, fixed first, with no local file as a fallback. This record keeps its file name and the text above as written.

## Amendment 2026-12-17: Lead repos

The owner now starts most work from two **Lead repos** (`CONTEXT.md`), the Knowledge base and the kit, whose sessions open with the **Overview**. Neither is the central dispatcher repo turned down above: a Lead repo stores no repo's state, the Overview is read live from each repo every time, and an Issue still lives in the repo it asks to change, where an `After:` points.
