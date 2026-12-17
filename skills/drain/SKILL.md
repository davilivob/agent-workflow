---
name: drain
description: Start a Batch run, which works through every spec this repo has ready after one confirmation and optionally pushes at the end.
disable-model-invocation: true
---

A **Batch run** (`~/.claude/kit/CONTEXT.md`) works through this repo's specs in one conducting session. It asks once, in section 2, and nothing more until the end. Read `docs/agents/workflow.md`, `docs/agents/project.md` and `~/.claude/kit/skills/unattended-run.md` first: from section 2's answer on, the run follows that file's **Unattended** and **End**. After each compaction (this conversation now opens with a summary of itself), do `unattended-run.md` **After a compaction** once, before anything else. Set the Session title's Phase to `batch`.

## 1. List

Run `slugs`: every slug's Claim and group, as `workflow.md` **Continue** defines them. It fails or is not found: the run does not start; say why, and never look them up by hand.

- In the run: **Ready** and **Needs a plan**. A **Blocked** spec whose blocker is itself in the run joins once that one merges.
- Left out, each with its reason: In progress, specs not committed (`uncommittedSpecs`), every other Blocked spec, Status unclear, Awaiting OS-bound verification, Issues.
- Order: what `After:` and `Overlaps: high` require first, the rest by slug.
- `.scratch/batch-run` already in `main`'s checkout: another Batch run's Claim, live or crashed. Its slugs are In progress. Report the file's modification time; never judge it stale yourself.
- **Groups**: read each spec in the run and put it under **Together** or **Alone**. It is Alone (it waits its turn and runs by itself), with a one-sentence reason, when any of these holds:
  - it has `Overlaps: medium` with another spec in the run;
  - it changes tests, verification tooling or build config themselves;
  - its verification competes for a shared resource: a fixed port, one local database, one simulator;
  - it is large by the Run records (`~/.claude/kit/CONTEXT.md`) under `docs/runs/`: a past spec's total is the sum of the `Tokens:` lines of its sections across every record, its size the largest `Spec:` among them; the rate for an `Execute:` value is the totals over the sizes of the past specs with that value, summed. This spec's estimate, that rate times its size, above twice the median past total: Alone, with the estimate in the reason. No Run record, or none with its `Execute:`: judge whether it is large enough alone to take a great deal of tokens or machine resources;
  - anything else in it you judge risky to run alongside others; say what.

  `After:` and `Overlaps: high` already make a spec wait (the order above) and are not reasons here. With `Worktree: no` there are no groups: one checkout means one spec at a time.

Done when: every spec under `.scratch/` that is neither `done` nor `wontfix` is either in the order or left out with a reason, and, with `Worktree: yes`, every spec in the order is Together or Alone.

## 2. Confirm

Write the list first: the order, in its two groups, Together and Alone, each Alone spec with its reason (with `Worktree: no`, say instead that the run goes one spec at a time because the repo has one checkout); one sentence per spec; how each `Merge:` will be handled (`auto` and `ask` merge, `manual` stays on its branch with its evidence, and whatever depends on it is skipped); what is left out and why; the In progress slugs. Two or more specs in the run: one line suggesting `/specs-review` first; it blocks nothing. Leave it out only when the last Specs review covered the run as it now stands: the latest `[specs-review] reviewed:` commit on `main` (`git log -1 --format='%H %s' --grep='^\[specs-review\] reviewed:' main`) lists every slug in the run, and no later commit touches any of them (`git log --oneline <that sha>..main -- .scratch/<slug>/ …` prints nothing); say so in its place, with that commit's short hash. Commit order decides, not the date: a review earlier the same day does not cover a spec committed after it. Then the **blockers** the owner can clear now, only listed, never enforced: uncommitted files in `main`'s checkout (`git -C <that checkout> status --porcelain`), marking those a spec in the run will touch, and the preconditions `project.md`'s Verification states (a program to close, a hub to open). Then one `AskUserQuestion`:

- Start or stop. Start is two options, in this order: 「開始，run 中途 commit 的 spec 經 Join check 後也加入，`Merge: ask` 照樣 merge」, marked the default, and 「開始，只跑這份清單」. Section 3 says what each lets join. The owner can name an In progress slug to take over only here, in this answer or in the words that started the run (`/drain，接手 <slug>`): it joins the order, continuing on its existing branch.
- Regrouping goes through Other in the same question: the owner moves specs between Together and Alone in words, and that answer wins over your grouping.
- With a `.scratch/batch-run` already there, start means taking over that run as well; say so in both start options. Without that, never overwrite the file.
- Push at the end, by the repo's Push policy and Deploy paths:
  - Deploy paths named: don't push; push only if no Deploy path is touched (the default); push even if one is touched. Under `Push: auto`, that last option says it deploys to production with nobody confirming.
  - No Deploy paths: push or don't.
  - `Push: owner`: not asked; the command is handed over at the end.

The owner's answer, the start option as picked, is the sentence `workflow.md` **Say where the authorization came from** quotes. If the owner picks stop, change nothing.

On start, write the order to `.scratch/batch-run` in `main`'s checkout, one slug per line. Never commit it. It is the run's Claim: another session's `/next` lists those slugs as In progress instead of offering them. Rewrite it whenever the order changes in section 3. Beside it, never committed either, write the run's **Notes** (`unattended-run.md`), `.scratch/batch-run-notes`, over any a crashed run left there: the start option, the push choice, any regrouping and any slug taken over, in the owner's words, and `main`'s `HEAD` before the run.

From here on the run is Unattended. `Push: auto`'s push after each commit does not apply; section 4 pushes once.

Done when: the owner answered, the authorization line is written, and, on start, `.scratch/batch-run` lists the order and `.scratch/batch-run-notes` holds the answer.

## 3. Run

**Slots**: at most 3 specs in flight. A spec holds a slot from the start of its plan (or its execution, with no plan) until it is merged, left as `manual`, failed or skipped. Whenever a slot frees, fill it straight away with the next spec in the order that can start: a Together spec while no Alone one runs; an Alone spec only once nothing else is in flight, and while it runs nothing new starts. A spec waiting for its verification or merge still holds its slot. With `Worktree: no`, one slot: one spec at a time, as before.

**Progress**: load `PushNotification` once, before the first spec starts (as `unattended-run.md` **End** says), and send one line at each of these: a spec's plan committed; a spec's execution handed back; each verification's result, with the reason when it fails; a spec merged, left as `manual`, failed or skipped, with the reason; a spec joined mid-run, `加入 <slug>（中途 commit，<short sha>）`, the sha of the commit that added its spec; a candidate that stays out, `沒加入 <slug>：<reason>`; `main` broken, at once. Print each line in the conversation too, as it is sent (e.g. `進度：<slug> plan 已 commit（2/3）`): the owner at the screen reads this session, not the phone. A load or a send that fails stops nothing; the final message lists what was not sent. At each of these steps and whenever a slot fills, set the Session title to `[<Device code>] <repo> · batch · <done>/<total> · <slugs in flight>`, done counting merged, `manual`, failed and skipped specs.

**Lookups**: whenever a slot frees, including when the last spec in the order frees its slot, redo the lookups of section 1 with `slugs --own-batch`, which leaves this run's own `.scratch/batch-run` lines out of the Claims; never take an In progress slug or a spec not committed. `slugs` fails mid-run: start nothing more, no spec and no Join check; what is in flight finishes and merges as usual; every spec not started and every candidate not yet joined is **Left for the next run**, which is not failed, skips nothing and leaves no line anywhere; and the final message gives the reason. Who joins:

- A spec on section 2's list that waits for a blocker in the run (section 1): once that blocker merges, with no Join check, under either start option. The owner saw it on the list.
- Under the default start option, also every Ready or Needs a plan spec off section 2's list and not in the order, however it became ready (committed mid-run, unblocked by a spec in the run or by work outside it): a **candidate**, which joins only by passing a Join check (below). Under 「開始，只跑這份清單」 there are no candidates: no spec off the list joins, not even one a spec in the run unblocked.
- A slug the owner says in this session not to add (「<slug> 不要加」) never joins; the final message lists it as Owner said not to add.

A spec that joins goes after the current order; several joining in one lookup are ordered among themselves as section 1 orders them, and each is Together or Alone by section 1's rules, judged against the specs in the run. Its `Merge: ask` counts as `auto` like the list's: the start option said so. No cap on how many join. Rewrite `.scratch/batch-run`, then fill any free slot as **Slots** says.

**Join check** (`~/.claude/kit/CONTEXT.md`), once per candidate per run (one that stayed out is not checked again): a background subagent with the description `<slug> join check` looks for the six findings of `specs-review` section 2 between the candidate and every spec in this run's order (a merged one as `main` has it, one in flight as its spec reads), `CONTEXT.md` and the ADRs under `docs/adr/` that touch what the candidate changes, and opens the file behind each finding to confirm the text. An `After:` or `Overlaps:` written only on the candidate's side is no finding: the candidate was written later, and the spec merging later resolves the conflict (`workflow.md` step 4); one a run spec wrote and the candidate lacks is. It changes no file, and hands back only its verdict and findings, each marked whether it needs a Design decision and which spec it would change, and, for one that needs none and changes only the candidate's spec, the exact text to replace. Then:

- No finding: it joins.
- Every finding needs no Design decision and changes only the candidate's spec: Self-applied (`triage.md`). Make those replacements yourself and commit the candidate's spec onto `main` as `workflow.md` **Commits** says, `[batch-run] join check: <what>`, the one-line reason in the body; then it joins.
- Any finding that needs a Design decision or would change another spec: it stays out, reason 「等 Specs review：<finding>」.
- The subagent fails or does not hand back, a **Network break** it is resumed from (`unattended-run.md`) aside: it stays out, with that reason.

A spec already in the run is never edited by a Join check, and carries on and merges regardless of any conflict with a candidate: the owner confirmed it, not the candidate.

A spec that depends on a failed, skipped or `manual` one is skipped, with that reason. Rely on git, not on memory: `.scratch/batch-run` is a Claim, not a state file, and a re-run or a compaction reads the same branches and specs; the notes hold only what git does not show, such as a skipped spec's reason, a candidate that stayed out or an owner's 「不要加」, and, the moment it happens and before acting on it, anything that ends new starts: an Owner stop in the owner's words, `main` broken, a failed `slugs`. After a compaction, judge the groups again from the specs, keeping any regrouping in the notes.

Subagents run in the background; you are woken as each finishes and take only its summary. Every git operation that lands on `main`, and opening each worktree and branch, is yours, one at a time, so that no two writers race on `main` or git's locks.

1. **Plan**, for Needs a plan: a background subagent with the description `<slug> plan` does `workflow.md` step 3, its Claim rule included, except that it leaves the finished `plan.md` uncommitted and hands back; you commit it on `main` at once, as step 3 says, so the uncommitted file is a Claim only while it is being written.
2. **Execute**: open `<slug>`'s worktree yourself (`Worktree: no`: its branch), then a background subagent with the description `<slug> execute` does `workflow.md` step 4 up to, and not including, the merge, there: `Execute: sdd` with `superpowers:subagent-driven-development`, `Execute: inline` by implementing and then running `code-review`. It writes any Awaiting OS-bound verification line. Tell it: work only in that worktree; never ask, never merge, never push; commit its progress on the branch; a fact the spec gets wrong is corrected on the branch and is no failure; if the spec's decisions must change, or it cannot start the subagents `sdd` needs (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`), stop there; and return only the result, whether it corrected a fact in the spec, the commands awaiting and any failure reason. Use the two descriptions exactly: the Run record assigns subagents to specs by them.
3. **Verify**, one branch at a time, as part of the merge sequence below, never two side by side: a subagent's report is not evidence. Run the Verification of `project.md` yourself on the branch, each command but the awaiting ones. Name the worktree in each command (`cd <worktree> && …`): the Run record times verify by it.
4. **Merge**, one at a time, in the order the specs finish; a spec that another's `After:` names merges first. `manual`: leave the branch and keep the output as evidence. `auto` or `ask`: first note whether it will fast-forward (`git merge-base --is-ancestor main <slug>`), then merge in `main`'s checkout and do `workflow.md` step 4's wrap-up. A conflict (`Overlaps:` low or medium): the spec merging later resolves it as `workflow.md` step 4 says, except that where it would stop and ask, `git merge --abort` and treat it as failed.
5. **`main` broken**: a merge that did not fast-forward gets the Verification again on `main`, the awaiting commands aside. It fails: no more merges and no new specs; no rollback, no push. Specs in flight finish on their own branches; do not merge them, and do not write their `Batch run failed` line: each branch is a Claim, and the next `/drain` lists it as In progress. Once they have all handed back, go to section 4's notification and final message.

**Failed** means a subagent could not finish its step, a **Network break** it is resumed from (`unattended-run.md`) aside, a verification did not pass, a merge could not be done, or the spec's decisions must change. The spec stops alone, and the others in flight carry on: commit any progress on its branch, add one line to its `## Comments` there, `- Batch run failed: <reason>`, set `Status` back if it says `done`, and commit. With `Worktree: no`, `git switch main`. No merge. The branch left behind is a Claim, so the next `/drain` lists it as In progress. With no branch yet, the reason goes in the final message only.

**Owner stop**: the owner's words in this session plainly asking the run to stop or to give back `main`'s checkout, by their meaning, with no set phrase (「停」, 「我要用 main checkout」). Any other words, 「<slug> 不要加」 included (**Lookups**), get their answer and the run goes on; asking whether they meant stop is itself a question to the owner, and the run asks none. On a stop:

- Start nothing more: no spec, no Join check, and no candidate joins; the lookups still run, only to list what is left. A Join check already running hands back and its verdict is dropped. Every spec not started and every candidate not yet joined is Left for the next run (**Lookups**).
- The spec holding `main`'s checkout (with `Worktree: no`, the one in flight; with `Worktree: yes`, none) **yields** it, even one whose Verification has passed with no merge begun. Every command already running, your Verification, a merge begun, its subagent's current command, runs to its end: a killed Unity batchmode leaves its `UnityLockfile`. A merge that completes makes it merged, and nothing yields. Otherwise, while its execute subagent still works, send it (`SendMessage`) the wrap-up: finish the current command, commit what is uncommitted on the branch as `[<slug>] wip: stopped by owner`, and hand back. A **Network break** (`unattended-run.md`) of that subagent once the stop is in effect is not resumed: the stop asks nothing more of it. Then wrap it up as **Failed** says, except: anything still uncommitted is committed as the same wip; no `## Comments` line, since it has not failed; and `git switch main` once `git status --porcelain` in `main`'s checkout shows nothing but `.scratch/batch-run` and `.scratch/batch-run-notes`. Its branch is its Claim, and `/drain，接手 <slug>` takes it over.
- A spec still at its plan finishes the plan, committed as step 1 says, and goes no further: it opens no worktree or branch and is Left for the next run.
- Every spec in a worktree finishes, is verified and merges as usual.
- Then section 4. The push goes as section 2 chose, unless the stop's own words say otherwise (「停，不要推」).

`main` broken still wins.

Done when: the lookup after the last spec found no candidate left to check (or a failed `slugs` left them for the next run), every spec in the order is merged, waiting as `manual`, failed, skipped or Left for the next run, and every candidate joined or stayed out with its reason; or `main` broke and every spec in flight has handed back; or the owner stopped it, the spec holding `main`'s checkout yielded, that checkout is on `main` and clean, every spec in a worktree is merged, waiting as `manual`, failed or skipped, and every other spec in the order and every candidate not joined is Left for the next run.

## 4. Finish

Delete `.scratch/batch-run` first, reading its slugs for the Run record before you do: the run takes no more specs, and a failed spec's branch is its own Claim. Every way out of section 3 comes through here, `main` broken included.

**Run record** (`~/.claude/kit/CONTEXT.md`), next, before the notification and the push: in `main`'s checkout run `run-record --route batch`, with `--slug <slug>` for every spec the order held, those section 3 added included, `--result <slug>=<merged | manual | awaiting | failed: <reason> | skipped: <reason> | stopped: owner | Left for the next run>` (`stopped: owner` for the spec that yielded to an Owner stop) for each, `--group <slug>=<together|alone>` for each (none with `Worktree: no`), `--fixed <slug>` for each whose execution corrected a fact in the spec, and `--push "<what section 2 chose and what this run will push, or why it will not>"`. Commit the file it names on `main` as `[batch-run] run record: <n> specs`, so the push carries it. It fails (no transcript found): no record, never one by hand; the final message says so.

The notification, as **End** says, right before the push or at the end when nothing will be pushed: how many merged, how many failed, whether it pushes, and, after an Owner stop, that it was one and the slug that yielded. Send another only if the push or a Deploy check fails.

**Notes**: read `.scratch/batch-run-notes` a last time for the final message and delete it, so the push finds `main`'s checkout clean.

**Push** as chosen in section 2, once, in `main`'s checkout, under the Push policy, the Rebase rule, the Guard and **End** (Deploy paths, `Push: owner`):

- Where the Rebase rule would ask: do not push, and say why.
- After a push: the Deploy check and Production check, as `workflow.md` says.

**The final message**, last: each spec's result (merged; `manual` with its evidence; failed or skipped with the reason; Left for the next run; after `main` broke, where each spec in flight stopped on its branch; the spec that yielded to an Owner stop, `stopped: owner`, with its branch and the sentence that resumes it, `/drain，接手 <slug>`); each spec that joined mid-run marked 中途加入, with the short sha of the commit that added its spec; each candidate that stayed out, with its reason (等 Specs review and the finding, Owner said not to add, the Join check failed, Left for the next run); the `[batch-run] join check:` commits, which the owner can revert on their word (`triage.md`); which specs ran side by side; each subagent resumed after a Network break (`unattended-run.md`); the Awaiting OS-bound verification list, and whether what was pushed includes a change still awaiting one; the push result; the Run record's path, or why there is none; the notifications not sent, if any. It opens with the commit list and push line, as **End** says. A Compact proposal, if one is due, goes here and nowhere earlier in the run.

Done when: the Run record is committed or its failure noted, the push, if any, has concluded with its checks, `.scratch/batch-run-notes` is gone, and the final message covers every spec from section 1 and every candidate section 3 found.
