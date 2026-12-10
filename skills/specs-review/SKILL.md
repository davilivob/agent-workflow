---
name: specs-review
description: Run a Specs review before a Batch run, read the specs /drain would take together, put every finding through the Disposition, grill the owner on what holds a Design decision, and estimate the run.
disable-model-invocation: true
---

A **Specs review** (`~/.claude/kit/CONTEXT.md`) reads the specs a Batch run would take together, before `/drain`, while the owner is still here to answer. It ends with specs that agree with each other and an estimate of the run, not a to-do list. Read `docs/agents/workflow.md`, `docs/agents/project.md` and `~/.claude/kit/skills/triage.md` first. Every commit it makes lands on `main` at once, as `workflow.md` **Commits** says for work that is not a branch's own. Set the Session title's Phase to `review`.

A `Context size:` line in this conversation saying it has crossed its threshold: before anything else, suggest `/clear` and then `/specs-review` again, since a large batch would otherwise force a compaction mid-review; go on only if the owner says so.

## 1. Scope

Find the specs exactly as `drain` section 1 does: the lookups of `workflow.md` **Continue**, then **Ready** and **Needs a plan**, in `drain`'s order, in its Together and Alone groups. List them in chat, one line each, with what is left out and why.

None: say there is nothing to drain, and stop. One: the cross-spec checks have nothing to compare; only the check against `CONTEXT.md` and the ADRs, and the estimate, remain.

Done when: the specs in scope, their order and their groups are written in chat.

## 2. Read

For each spec in scope, read every committed file in its `.scratch/<slug>/` (`git ls-files .scratch/<slug>/`), not only `spec.md`: a repo may keep decisions in another file there. Then `CONTEXT.md` and every ADR under `docs/adr/` that touches what these specs change.

Find, across all of them:

1. **Contradiction**: two specs decide the same thing differently, or a spec contradicts `CONTEXT.md` or an ADR.
2. **Undone work**: an earlier spec in the order builds something a later one removes or replaces.
3. **One rule would do**: two specs each hard-code a list that one general rule would cover.
4. **Stale sentence**: a sentence from before a decision changed, or an old name left after a rename.
5. **Relationship**: an `After:` or `Overlaps:` that is wrong (as `workflow.md` **The pipeline** judges it), missing, or written on one side only.
6. **Term**: a glossary term in `CONTEXT.md` that no longer fits what it now covers.

Open the file behind every finding and confirm the text is there; drop what does not hold.

Done when: every finding was confirmed against its file.

## 3. Disposition

Every finding goes through the Disposition of `~/.claude/kit/skills/triage.md` (**Previous report**, **The tree**, **Deciding "no Design decision"**, **Issues of branches 1 and 3**, **Default**, **處置**); it is not restated here. Before the tree, read the previous report: the body of the newest `[specs-review] reviewed:` commit (`git log -1 --format=%B --grep='^\[specs-review\] reviewed:' main`; none: skip), and leave out a finding as `triage.md` **Previous report** says: its Drop reason still holds, or its Issue is still open.

- **Self-applied**: a stale sentence, the missing side of an `Overlaps:`, an old name left after a rename the specs already agree on. Commit `[specs-review] self-applied: <what>`, the one-line reason in the body.
- **Issue** (branch 1): a finding whose fix is in another repo.
- **No lowest tier**: every finding that goes to Triage is asked on its own, never batched.
- **Verdicts** Triage offers, and the **Default**, are section 4's.

A relationship between two specs that section 4 may merge waits for that answer: a merge drops the lines naming each other.

No finding at all, or none that needs a decision: say the specs are ready to drain, and go to section 5.

Done when: every finding has an outcome, and every Triage finding is listed for section 4.

## 4. Grill

The Triage offers **Grill (recommended, first)**, **Issue** and **Drop**, overriding `triage.md` **Default** and its Apply: the Design decisions are made now, while the owner is here, so the Batch run starts on specs that agree. Lay each finding out and ask as `triage.md` **Triage** says, the costliest first; one answered Grill is grilled straight away (`triage.md`), round by round. Write each round's answers straight into the specs, `CONTEXT.md` and ADRs, and commit them that round, `[specs-review] <what was decided>`. The owner accepts them from the diff: no `/to-spec`, and no owner review of the spec as in **The pipeline** step 2.

A spec whose finding was set aside as Issue or Drop is not covered by this review unless the owner says so: say in chat which it is, and leave it out of the `reviewed:` commit's slugs. `/drain` still runs it unless the owner holds it back.

**Merging two specs**, once the owner decides they are one piece of work: combine them as `workflow.md` **Spec and Plan** says; ask only the merged spec's `Merge:`. The deleted directory goes through the deletion rule there: list each decision's new home and get the owner's approval before deleting.

Then say the specs are ready to drain.

Done when: every Design decision is answered, and each Grill committed.

## 5. Estimate

Redo section 1 if section 3 or 4 changed the scope or the order. Then record the review, with or without findings, so `drain` can tell which specs it covered: on `main`, `git commit --allow-empty --only -F -` (`--only` keeps whatever another session staged out of it), the message `[specs-review] reviewed: <the slugs now in scope, comma-separated>`, and as its body the `處置` section of `triage.md`: one line per finding, with its outcome (Self-applied with the commit short hash, Issue with number and URL, Grill with the commits it landed, Drop with the reason); no finding: the single line `無建議`. There is no report file, so the next Specs review reads these lines (section 3).

In chat only; never written to a file. Estimate the run `drain` would make of the specs as they now stand, in section 1's order and groups (`drain` section 3, **Slots**).

Give, each with a one-line basis:

- **Time**: wall-clock, start to final message.
- **Tokens**: output, cache read and cache write, for the whole run.
- **Model and effort** for the conducting session.
- **Runs**: how many `/drain` runs it takes before the Context limit (`~/.claude/kit/skills/unattended-run.md`) cuts one short, and after which spec.

Base it on:

- This repo's Run records (`~/.claude/kit/CONTEXT.md`), every one under `docs/runs/`, whichever device wrote it: per KB of spec, each step's wall time and tokens by `Execute:`; from the Batch run records, the conducting session's Context size at start and end, its growth per spec, its compactions and how many specs ran side by side.
- Only when there is no Run record: this repo's past `/drain` sessions on this device: the `.jsonl` files in the directory under `~/.claude/projects/` named after the absolute path of `main`'s checkout (`git worktree list`, its first line) with every character other than a letter, a digit or `-` replaced by `-`; of those, the ones whose first user message carries `<command-name>/drain</command-name>`. From them take the working time and tokens per KB of spec (from each assistant message's `usage` and the timestamps), the context the conducting session started with, and how much it grew per spec.
- The specs themselves: how many, their size in KB, their user stories, `Plan:`, `Execute:`, `Worktree:` and `Overlaps:` (what can run side by side), and the verifications `project.md` and each spec name.

Neither a Run record nor a past `/drain` session on this device: estimate from the specs alone, and say there is no history and the confidence is low. Each estimate's basis names its source: the Run records, this device's transcripts, or the specs alone.

Then say: `/clear` after this review and start `/drain` fresh, so the conducting session does not spend its context on the review.

Done when: the `reviewed:` commit, its body carrying the `處置` lines, is on `main`, and the four estimates, each with its basis, are in chat.
