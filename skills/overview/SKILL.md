---
name: overview
description: Show the Overview, what is due or waiting in every repo on this device, and start what the owner picks from it. Use when the owner asks what is due or waiting across their repos, or picks items from an Overview or a Lead session's opening summary.
---

The **Overview** (`~/.claude/kit/CONTEXT.md`) is a report; the owner's pick is what starts anything.

## 1. Show

Run `overview` (the kit's `bin/`, on PATH with `slugs`) and paste what it prints, unchanged and outside any code block: it is markdown, for the owner to read rendered. It fails or is not found: give its reason and stop, never check the repos one by one by hand.

It prints every item, one line each under its group: repo, slug, what it is, and when it last moved where that is known; then the upkeep due (audits, an old or missing `workflow.md`), each with its repos, the open Issues per repo, and what cannot be told. A repo with none of these is not named. A date never makes a Claim stale: that is the owner's to judge.

The owner already picked in the message that brought you here, such as a reply to the opening summary: run it all the same, to check each pick against it, and go on to section 2. Otherwise stop here and wait for the pick.

Done when: the Overview is in chat, and the owner has picked or you are waiting.

## 2. Read the pick

- **Lead session only**: this repo is the kit, or the one `repo=` in `~/.claude/knowledge_base.conf` names, worktrees included. Anywhere else the Overview is all there is: say which repo to open and what to type there.
- **Scope**: only the repos and items the owner named. "都跑" covers what that sentence mentions, no more. A repo named alone means its `next`. Which repo or which item is unclear: ask.
- A repo's name in the Overview is its path under one of the roots in `~/.claude/drift-roots`.

Write the authorization line (`workflow.md`, **Say where the authorization came from**) with the owner's sentence, then the list: repo, item, where it runs.

Done when: every pick has one repo, one item and a place to run.

## 3. Start

| Item | Where | How |
| --- | --- | --- |
| `sync-workflow` | this session | call the skill with the repo's absolute path, one repo after another |
| an item under a group | this session | look at that item alone, as below; report only |
| `next`, or a repo named with no item | this session | call the skill with the repo's absolute path; report only |
| `rule-audit`, `outcome-audit` | a session in that repo | one session per repo; both picked: rule first, then outcome, in that one session |

A `sync-workflow` whose target the Guard keeps this session from editing (the Knowledge base, from the kit) runs in a session in that repo too, never through Bash here.

**An item under a group**: read **Continue** in `~/.claude/kit/templates/workflow.md` once, however many items were picked. Then, by the group it is under:

- 待處置: a report, which `slugs <slug>` does not know. Read `.scratch/<slug>/report.md` on that repo's `main`; the next step is its Disposition.
- 寫作中 spec: not committed, so in none of Continue's groups. Say that it is still being written, and leave it alone.
- Any other: run `slugs <slug>` from that repo's root, report it as Continue says for its group, and offer its next step.

The rest of the repo is not looked at.

After a `next` report or an item's, an item the owner wants started is a Dispatch: `~/.claude/kit/skills/dispatch.md`, **Where the work runs**.

**A session in that repo**: read `~/.claude/kit/skills/dispatch.md` and dispatch it as it says; the sentence it hands the owner when no session starts is here the command to type (`/rule-audit`). The Brief's Task says, in this order:

1. First handle this repo's Drift report as `global.md` says. Then look at whether the item is still due: another device may have done it. No longer due: report that and stop.
2. Call the skill with the Skill tool, by name; both audits: `rule-audit`, then `outcome-audit` once the first has finished.

Done when: every pick is done here, started in its own session (linked), or handed to the owner with its command; report one line each.
