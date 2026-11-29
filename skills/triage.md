# Triage

How a skill handles the items it puts before the owner: findings of an audit or review, or a Request. A finding that holds no Design decision (`CONTEXT.md`; `workflow.md` **When a grill applies**) is **Self-applied**; one that holds one, and every Request, goes through **Triage**. Each skill points here, says which of its items take which and which verdicts its Triage offers, and adds only what is its own.

## Self-applied

- Make the change now, without asking.
- One commit per finding or per group of related ones, with the prefix the skill names and the one-line reason in the message body. Commits land as `workflow.md` **Commits** says.
- The final report tells the owner that any of them can be reverted on their word.

## Triage

Change nothing an item would touch until the owner has given its verdict.

**Lay out** each item in full, in plain words: what it says or what was found, and where (the file and its text, or the Request's URL); why; what it would touch; and the recommended verdict, with a one-line reason that also names any conflict with a rule here or another item. Where the recommended verdict is Request, the item is the Request's draft, made as `send-request` section 2 says: its title and full body exactly as they would be sent.

**Ask** with `AskUserQuestion`: one question per item, offering only the verdicts the skill offers, the recommended one first; at most four questions per call, the rest in the next call. A skill that offers a single verdict asks no question (`AskUserQuestion` needs two options at least): it lays the item out and goes straight into that verdict.

**Verdicts**:

- **Apply**: done now. Only for a change to this repo that is complete and leaves nothing to decide; a change to another repo, the kit included from outside it, is never Apply and never offered as Apply.
- **Grill**: decided now, round by round as `grilling` does; each round's decisions are written into the files they belong to and committed that round.
- **Request**: left for later as a Request in the repo it would change, this repo included, filed with `send-request`. The Triage question was its review when the item laid out its draft: it is sent as shown, without asking again; otherwise `send-request` reviews the draft as usual. An item that is already a Request stays open: comment on it that it waits for a grill, listing the decisions the owner has to make, and the owner runs `/grill-with-docs <its URL>` by hand. The owner's pick is the consent to send or comment.
- **Drop**: not done. Write the reason (the owner's, or the recommendation's when the owner picked it as it stood) where the skill says, its report by default, so the same item is not raised again for the same reason. An item that is already a Request is closed with the owner's reason, as `workflow.md` **Requests** says.
