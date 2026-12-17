---
name: overview
description: Show the Overview, what is due or waiting in every repo on this device, and start what the owner picks from it. Use when the owner asks what is due or waiting across their repos, or picks items from an Overview or a Lead session's opening summary.
---

The **Overview** (`~/.claude/kit/CONTEXT.md`) is a report; the owner's pick is what starts anything.

## 1. Show

Run `overview` (the kit's `bin/`, on PATH with `slugs`) and paste what it prints, unchanged, in a code block. It fails or is not found: give its reason and stop, never check the repos one by one by hand.

The owner already picked in the message that brought you here, such as a reply to the opening summary: run it all the same, to check each pick against it, and go on to section 2. Otherwise stop here and wait for the pick.

Done when: the table is in chat, and the owner has picked or you are waiting.

## 2. Read the pick

- **Lead session only**: this repo is the kit, or the one `repo=` in `~/.claude/knowledge_base.conf` names, worktrees included. Anywhere else the table is all there is: say which repo to open and what to type there.
- **Scope**: only the repos and items the owner named. "都跑" covers what that sentence mentions, no more. Which repo or which item is unclear: ask.
- A repo's name in the table is its path under one of the roots in `~/.claude/drift-roots`.

Write the authorization line (`workflow.md`, **Say where the authorization came from**) with the owner's sentence, then the list: repo, item, where it runs.

Done when: every pick has one repo, one item and a place to run.

## 3. Start

| Item | Where | How |
| --- | --- | --- |
| `sync-workflow` | this session | call the skill with the repo's absolute path, one repo after another |
| `next` | this session | call the skill with the repo's absolute path; report only |
| `rule-audit`, `outcome-audit` | a session in that repo | one session per repo; both picked: rule first, then outcome, in that one session |

A `sync-workflow` whose target the Guard keeps this session from editing (the Knowledge base, from the kit) runs in a session in that repo too, never through Bash here.

After a `next` report, an item the owner wants started is theirs to open: name the repo to open a session in.

**A session in that repo**: `start_session` (deferred: load it with ToolSearch `select:mcp__ccd_session__start_session`) with `initiation: "user_asked"`, `cwd` the repo's absolute path, `context: "fresh"`, and `use_worktree: false` written out, because an audit runs in the main checkout and a Lead session in a worktree would otherwise give it one. Its brief says, in this order:

1. The owner's sentence, quoted, with its date: it is the authorization.
2. First handle this repo's Drift report as `global.md` says. Then look at whether the item is still due: another device may have done it. No longer due: report that and stop.
3. Call the skill with the Skill tool, by name; both audits: `rule-audit`, then `outcome-audit` once the first has finished. A slash command written in a brief is plain text and starts nothing.
4. Ask the owner in that session, with `AskUserQuestion`, whatever the skill asks.
5. End with what was done, the commits and the push.

No `start_session`, a start refused, or a session waiting for the owner to trust its folder: tell the owner which repo to open and which command to type (`/rule-audit`).

Done when: every pick is done here, started in its own session (linked), or handed to the owner with its command; report one line each.
