# Triage

How a skill handles the items it puts before the owner: findings of an audit or review, or an Issue. Every finding or recommendation of a report goes through a **Disposition** (below): one that holds no Design decision (`~/.claude/kit/CONTEXT.md`; `workflow.md` **When a grill applies**) is **Self-applied**; one that holds one, and every Issue, goes through **Triage**. Each skill points here, says which of its items take which and which verdicts its Triage offers, and adds only what is its own.

## Disposition

Every skill whose report carries findings or recommendations ends with one Disposition, its outcomes written into that report. An Issue picked from `/next` gets a Triage, not a Disposition.

**Previous report**: before the tree, read the previous report of the same skill (each skill says where it is); leave out an item whose Drop reason there still holds, and an item its 處置 sent to an Issue that is still open. Read which are open through this repo's Channel, as `workflow.md` reads a cross-repo `After:`: for each repo those Issues were filed in, one listing of its open Issues as **Continue** reads them, with `-R <owner/repo>` (Gitea: `-r`), raising `--limit` when it comes back full; match each Issue in 處置 by its number against the listing of the repo its URL names. A listing that fails leaves its Issues Unknown, and Unknown counts as open: a miss shows up one run later, a repeat costs the owner a disposition. An item whose Issue has closed is no longer left out: found again, it is raised again.

**The tree**: each item takes the first branch that fits.

1. It would change another repo (the kit, or workbot from outside the kit; in the kit, the kit's files are this repo's): **Issue** there, a Proposal for the kit.
2. It holds no Design decision, and lands complete in this session and this repo with verification passing: **Self-applied**.
3. It holds no Design decision but cannot land here: **Issue** in this repo, its `## What` opening with `沒有要決定的，只差執行。`.
4. Otherwise: **Triage**, offering Apply, Grill, Issue, Drop (each skill may narrow them).
5. The **Lowest tier**'s Triage items, two or more, go as one batch.

**Deciding "no Design decision"**: the extended Design decision in `~/.claude/kit/CONTEXT.md`. Follow what the latest commit, spec or ADR settled (`git log -S`), failing that what the Guard, the Drift hook or the skill actually does. Text that only restates a tool or another rule, or a move that keeps the meaning, is no decision. A rule about the owner, the owner boundary, a push or a deploy with no record behind it is a decision. Unsure between doing more and doing less, do less: a kept line costs characters, a wrong change costs behaviour. The owner overrules any Self-applied by a revert.

**Issues of branches 1 and 3**: drafted as section 2 of `~/.claude/kit/skills/send-issue/SKILL.md` says and reviewed as its section 3 says, in the same `AskUserQuestion` calls as the Triage questions.

**Default**: an item holding a Design decision is recommended Issue, Grill second, so one report does not become stacked grills; a skill may change it.

**Lowest tier**: each skill names which of its own ranks is lowest, keeping its own ranking words, or names none. Two or more Triage items there: lay each out in one line, and the combined Issue's full draft, then one `AskUserQuestion` question with options `全部 Drop`, `合成一個 Issue`, `逐條問`. `逐條問` puts each through Triage as usual. One item: an ordinary Triage question.

**處置**: every report has a section `處置`, one line per item: the item, then its outcome: Self-applied or Apply with the commit short hash, Issue with number and URL, Grill with the spec slug or the commits it landed, Drop with the reason. A report committed before its Disposition carries the single line `待處置`; a report with no items carries `無建議`.

## Self-applied

- Make the change now, without asking.
- One commit per finding or per group of related ones, with the prefix the skill names, the message `[<prefix>] self-applied: <what>` (rule-audit's `delete:`, `trim:`, `keep:` and drain's Join check, `[batch-run] join check:`, aside) and the one-line reason in the message body. Commits land as `workflow.md` **Commits** says.
- The final report tells the owner that any of them can be reverted on their word.

## Triage

Change nothing an item would touch until the owner has given its verdict.

**Lay out** each item in full, in plain words: what it says or what was found, and where (the file and its text, or the Issue's URL); why; what it would touch; and the recommended verdict, with a one-line reason that also names any conflict with a rule here or another item. Where the recommended verdict is Issue, the item is the Issue's draft, made as section 2 of `~/.claude/kit/skills/send-issue/SKILL.md` says: its title and full body exactly as they would be sent. A layout to decide is drawn as `workflow.md` **Draw the screen first** says.

**Ask** with `AskUserQuestion`: one question per item, offering only the verdicts the skill offers, the recommended one first; at most four questions per call, the rest in the next call. A skill that offers a single verdict asks no question (`AskUserQuestion` needs two options at least): it lays the item out and goes straight into that verdict.

**Verdicts**:

- **Apply**: done now. Offered only for a change to this repo that is complete and leaves nothing to decide, so never for a change to another repo, the kit included from outside it.
- **Grill**: decided now, round by round as `grilling` does; each round's decisions are written into the files they belong to and committed that round.
- **Issue**: left for later as an Issue in the repo it would change, this repo included, filed by reading `~/.claude/kit/skills/send-issue/SKILL.md` and following it; its section 3 says when this question was the draft's review, so it is sent without asking again. An item that is already an Issue stays open: comment on it that it waits for a grill, listing the decisions the owner has to make, and the owner runs `/grill-with-docs <its URL>` by hand. The owner's pick is the consent to send or comment.
- **Drop**: not done. Write the reason (the owner's, or the recommendation's when the owner picked it as it stood) where the skill says, its report by default, so the same item is not raised again for the same reason. An item that is already an Issue is closed with the owner's reason, as `workflow.md` **Issues** says.
