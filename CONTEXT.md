# kit

The owner's agent workflow: the rules, templates and skills every project and device shares.

## Language

**Owner**:
The one person who decides designs, corrects specs, and alone runs production writes and SSH — and `git push` where the project's Push policy is `owner`. Elsewhere an agent may push; under `ask` every push waits for the owner's consent at the Guard's prompt.
_Avoid_: user, maintainer

**Owner message**:
What the owner said in a session: a typed message, an answer to a question the agent asked, a slash command, or a button that sends a message for them (`Try again`). What the system puts into the conversation (a task notification, another session's Brief or report, a hook's output, the `[Request interrupted by user]` line) is not one.
_Avoid_: prompt, user message

**Template**:
A file in `templates/` that `/sync-workflow` copies into a repo; `workflow.md` is carried verbatim under a `Template: <sha>` line naming the last kit commit that changed it.

**Guard**:
The hook that mechanically enforces the owner boundary and the commit rules. The written rule stays the single source; the guard is its backstop.
_Avoid_: guardrail, git hook

**Deploy paths**:
In a repo where a push to `main` deploys automatically, the allowlist of paths whose change triggers that deploy; a push touching none of them deploys nothing. Listed in the repo's owner boundary.
_Avoid_: deploy filter, trigger paths, paths-ignore

**Production URL**:
The public address a deployed project serves, named in its owner-boundary entry. A project with one gets a Production check after each deploy; one without gets none.
_Avoid_: site URL, live link

**Deploy check**:
Watching the deploy runs a push triggered until they conclude: success, failure, or Unknown when they cannot be seen through. Only for a push the agent made.
_Avoid_: CI check, post-deploy check

**Production check**:
Looking at the Production URL after a Deploy check succeeds, as a visitor would and with reads only: the page loads, the console is clean, and a visible change shows. Distinct from the Deploy check, because a deploy can succeed while production stays broken.
_Avoid_: smoke test, post-deploy check

**Eye check**:
Looking, before reporting as done a change the owner will see, hear or open, at the changed part itself: reached the way the owner reaches it, where the owner will look at it, large enough to judge its details, after the change has taken effect. Measured instead where the agent cannot perceive it (sound); reported as not seen, never as done, where this device cannot reach it. A Production check is the Eye check of a deployed site.
_Avoid_: visual check, smoke test, verification (that is the repo's verification command)

**Claim**:
The visible trace that a session is working on a slug: an uncommitted `plan.md` while a plan is being written, a worktree or branch named after the slug while it is executed, a line of the uncommitted `.scratch/batch-run` while a Batch run has it queued, a `.scratch/<slug>/` in the main checkout with no committed `report.md` while a probe runs or waits to be resumed, or an Outcome audit or an `/arch-audit` runs. One worktree is one Claim, even when its directory and its branch have different names. The `slugs` command decides it.
_Avoid_: lock, reservation

**Route**:
The path a grilled change takes to `main`: **Direct** (no spec; the grill session implements it), **Inline** (a spec; a new session implements it itself), or **SDD** (a spec, with or without a plan; subagents implement it).
_Avoid_: path, track, mode

**Batch run**:
One session conducting every spec a repo has ready, once the owner has confirmed the list: specs the run judges safe to run together are planned and executed side by side, each on its own branch, and merged into `main` one at a time; the rest wait their turn. Unless the owner keeps it to that list, a spec committed while it runs joins once a Join check passes. It asks nothing more until the end: a spec it cannot finish stays on its branch while the rest go on. The owner can stop it from its session: it starts nothing more, the spec holding the main checkout yields it and waits on its branch for the next run, and the rest finish. Started with `/drain`.
_Avoid_: drain (that is the command), sweep, queue, autopilot

**Specs review**:
A look, before a Batch run, at the specs it would take, read together with `CONTEXT.md` and the ADRs: for decisions that contradict each other, work a later spec undoes, lists that one rule could replace, stale sentences, wrong or one-sided `After:` and `Overlaps:`, and terms that no longer fit. It fixes what needs no Design decision itself, so the owner overrules by a revert, grills the owner only on the Design decisions, and ends with an estimate of the run: how long, how many tokens, which model and effort. The owner is there throughout; it comes before the run, not after. Started with `/specs-review`.
_Avoid_: Drain review, Batch review (both read as an after-the-fact review), cross-spec grill, spec audit

**Join check**:
A look a Batch run takes at a spec that became ready while it runs, before the spec joins: the lenses of a Specs review, against the specs in the run, `CONTEXT.md` and the ADRs. A finding that needs no Design decision and touches only that spec is Self-applied; any other keeps the spec out of the run until a Specs review. Needs no owner present, unlike a Triage.
_Avoid_: Triage (that puts items to the owner for a verdict), mid-run review, join review

**Run record**:
What a session that plans or executes specs leaves behind about how it went, committed in the repo so every device reads it: per spec, each step's wall time, tokens, and the model and effort of whoever did it, and its result. Measured from the session's transcript, never estimated. A Batch run leaves one for the whole run. Read by a Specs review's estimate, a Batch run's grouping and an Outcome audit.
_Avoid_: log, telemetry, stats

**Outcome audit**:
A look back over what a repo built: how often a finished feature was later reworked at the owner's word, and whether that tracks how its spec was set up (`Merge:`, `Plan:`, `Execute:`, Route, size, model, effort). Its sources are the specs, plans, commits and Run records, and, on a device that has them, the transcripts. It also looks at the owner's habits: requests typed out again and again that a skill could take over, and skills left unused. It ends with a Disposition of its recommendations; what belongs to another repo (the kit, for anything every project should follow) becomes an Issue there. Started with `/outcome-audit`; the session-open report reminds the owner when one is due.
_Avoid_: retro, review, curation audit

**Probe report**:
What an unattended probe of a running project leaves behind — `/soak-tune` tuning its parameters under long or heavy load, `/ux-probe` working through its interface as a user would: observations with their evidence, and ranked recommendations unless the owner agreed to numbers only. Never a decision in itself: it is committed awaiting a Disposition, done in a later session the owner is present for, since agreeing to a probe never covers changing the project.
_Avoid_: audit, findings, spec

**Probe harness**:
Code a probe uses to apply load or take measurements — a stress scene, a decision loop — kept apart from the project's own code, in paths the owner names when agreeing to the probe. A probe may write or change it there, and commits it with its results, so a later night can reuse it; the project's own code it never changes.
_Avoid_: test code, tooling, fixture

**Rule audit**:
A pass over a repo's own rule layer — never the files the kit carries in — for content in the wrong file, duplicates that disagree or will silently go stale, rules handing the owner work they never asked for, and rules a tool or hook already enforces. It ends with a Disposition of its findings, each marked keep, trim or delete, and a committed report with the size of the rule layer, compared with the last one. Started with `/rule-audit`; the session-open report reminds the owner when one is due.
_Avoid_: probe, review, cleanup

**Issue**:
A GitHub or Gitea issue filed in a repo asking it to change something, from another repo or from the repo itself (anything the owner set aside for later). It waits there until the owner, after a Triage, applies, drops or grills it. A spec that needs it done first names it in `After:`.
_Avoid_: Request, ticket, dispatch

**Channel**:
The CLI a repo's issues are read and written through: `gh` when its origin is on `github.com`, `tea` when it is on any other host (a self-hosted Gitea). A repo lists and closes its Issues, and checks a cross-repo `After:`, through its own Channel; `/send-issue` files one through the target's. The kit's `channel` command implements it.
_Avoid_: forge, provider, backend

**Proposal**:
An Issue to the kit, brought back from another repo where it was tried first. A session outside the kit files a Proposal instead of editing the kit; one in the Knowledge base may make a change too small for a spec itself.
_Avoid_: feedback, suggestion, inbox

**Disposition**:
How every finding or recommendation a report puts forward gets an outcome, so none is left to fade, done before it was decided, or grilled when nothing needed deciding. Each goes, in order: to an Issue when it would change another repo; Self-applied when it holds no Design decision and lands complete in this session; to an Issue marked as needing only execution when it holds none but cannot land here; otherwise to a Triage, where the owner gives it Apply, Grill, Issue or Drop. The lowest-ranked items go to the owner as one batch. Every skill whose report carries findings or recommendations ends with one, its outcomes written into that report; an Issue picked from `/next` gets a Triage, not a Disposition.
_Avoid_: routing, sorting, triage (for the whole tree)

**Triage**:
Putting items to the owner one at a time — an Issue, or a finding of an audit or review that holds a Design decision — each laid out in full with a recommended verdict, for the owner to give one: **Apply** (done on the spot; only for a change to this repo that leaves nothing to decide), **Grill** (decided on the spot, in grill rounds), **Issue** (left for later as an Issue in the repo it would change; an Issue already stays open, marked for a grill) or **Drop** (not done, with the reason recorded). Each skill that triages says which verdicts it offers. The first look at an Issue the owner picks is one Triage. Within a Disposition, the branch for whatever holds a Design decision.
_Avoid_: review, screening, verdict pass

**Self-applied**:
How a finding that holds no Design decision is handled: the session makes the change and commits it with a one-line reason, and the owner overrules it by a revert. The counterpart of Triage, and needs no owner present. Within a Disposition, the branch for whatever holds no Design decision and lands complete in this session.
_Avoid_: auto-fix, silent fix

**OS-bound verification**:
A verification step that runs only on one operating system. A change that needs it merges once everything else has passed; the step stays open on its spec until a device on that OS runs it, whichever device wrote the change.
_Avoid_: platform test, Windows test

**Drift**:
A local repo differing from its remote: behind, ahead, uncommitted changes, or a branch with no upstream.
_Avoid_: out of sync, unsynced

**Push policy**:
What a repo declares about agent pushes, one value for every device: `owner` (every push is the owner's), `ask` (the default: the Guard asks at every push) or `auto` (a push of `main` goes out right after its commit, without the Guard asking). Force, delete, tag, mirror and refspec pushes are the owner's under all three, except `HEAD:main` from `main` under `auto`.
_Avoid_: push mode, auto-push

**Pull policy**:
What a repo declares about bringing `main` up to date with its remote, one value for every device: `ff` (the default: fast-forward only) or `rebase` (`main` diverged from its remote, or its push rejected, is rebased onto it, unless that is unsafe).
_Avoid_: sync method, pull mode

**Unknown**:
The state when something cannot be checked: Drift (the remote could not be reached), an Issue's state, a Deploy check that timed out. Never the same as a pass.
_Avoid_: synced, clean

**Retired repo**:
A repo the owner no longer works on from this device, listed so this device's Drift scan skips it. It is counted, never silently hidden; a session opened in it still checks its Drift.
_Avoid_: archived, ignored, old repo

**Silent failure**:
A toolchain or environment failure that reports nothing, or reports something other than its cause, and cost more than half an hour. Recorded per repo so nobody follows the wrong lead twice; unlike a lesson, it says how a tool misleads, not how the agent should work.
_Avoid_: gotcha, landmine, known issue

**Knowledge base**:
The one repo where the owner gathers knowledge that is no repo's own, named per device in `~/.claude/knowledge_base.conf`; the kit never names it. A session elsewhere reads it when a problem is no repo's own, and writes into it only Notes, into its inbox; the Knowledge base's own sessions sort what arrives.
_Avoid_: notebook; a repo's own docs are `CONTEXT.md` or `project.md`, not its knowledge base

**Lead repo**:
A repo the owner starts work from, for work that may land in any repo: the Knowledge base, for planning and giving orders, and the kit, for workflow upkeep across every repo. The default starting point, never the only one: a session can still be opened in any repo. It keeps no copy of another repo's state.
_Avoid_: hub, dispatcher, conductor, control repo

**Lead session**:
A session opened in a Lead repo, its worktrees included. It opens with the Overview's summary, and may start `sync-workflow`, `rule-audit`, `outcome-audit` and `next` for another repo once the owner has picked that item from the Overview; other work the owner asks for it does itself or Dispatches.
_Avoid_: main session, orchestrator, parent session

**Overview**:
Every repo under this device's Drift roots, Retired ones only counted, with what is due or waiting in each: an old `workflow.md`, audits due, specs and Claims by their Continue group, open Issues. Read live each time from local state and each repo's Channel, without a fetch, and never stored; what cannot be read is Unknown. A report, never leave to start anything: that takes the owner's pick. The `overview` command prints it in markdown, one line per spec, Claim and report awaiting a Disposition under its group, then the upkeep and Issues of each repo that has any; a Lead session opens with its summary.
_Avoid_: dashboard, roundup, status board

**Dispatch**:
Opening a session in a target repo to do work the owner asked for, with a Brief. The dispatching session, usually a Lead session, hears back through the session's report and checks it against git before telling the owner. Needs the owner's words first; a Dispatch never creates consent.
_Avoid_: delegate (that is a subagent's), hand off, Issue (that waits for a Triage)

**Brief**:
The message a dispatched session starts from: the task, its limits, what done looks like, and an Authorization part quoting the owner. Written by an agent, so never itself the owner's consent: the dispatched session checks the quote before its first change.
_Avoid_: prompt, handoff document, spec

**Dispatched session**:
A session another session opened with a Brief. It asks the owner in its own conversation, and ends with a report whose first line says done, waiting, stopped or failed.
_Avoid_: child session, worker, subagent (that runs inside a session)

**Note**:
One piece of knowledge that is useful outside the repo where it was learned, written into the Knowledge base's inbox and committed there.
_Avoid_: lesson (that is a repo's own), memo, inbox entry

**Design decision**:
A decision only the owner makes: a choice between alternatives that changes existing behaviour (in a repo of rules or docs, the text itself is the behaviour), or one `project.md` lists as always a design decision. A change the owner already gave in full (copy, a single value, a Proposal applied as written), or already settled in a commit, spec or ADR, leaves no decision; nor does removing text that only restates what a tool or another rule already does, or moving text without changing what it says. A grill asks it as a question.
_Avoid_: product decision, big decision

**Technical decision**:
A decision that changes no existing behaviour. The agent makes it and writes a one-line reason where the work is recorded; the owner may overrule. Deciding it is not leave to act on it.
_Avoid_: implementation detail, minor decision

**Restatement**:
The owner telling, in their own words, what the agent has laid out — one plan it just proposed, or the whole landscape of a grill so far — so that a gap between what the two understand shows before more decisions stack on it. Optional: a grill offers it as `workflow.md` says, and the agent answers one as `global.md` says.
_Avoid_: recap (that is the agent's), summary, read-back (that is word for word)

**Session title**:
The name a session shows in the app's sidebar and in Remote Control: `[<Device code>] <repo> · <Phase> · <topic>`, the repo being the short name of the repo the work belongs to, and the topic the slug once there is one. The agent sets it as `global.md` says.
_Avoid_: session name, label

**Context size**:
How many tokens a session's last model call was sent, measured from its transcript. Counted in absolute tokens, not as a share of the context window, which a hook cannot see.
_Avoid_: context usage, context percentage

**Compact proposal**:
The agent offering the owner, at a natural break, a `/clear` when everything the work needs is already in files, with the next step as a sentence the owner can send as is, naming the work itself, never "continue". Prompted when the Context size first crosses its threshold, and again at each further step; only the owner runs it. With something not yet in files there is none: compacting is left to Claude Code.
_Avoid_: auto-compact (that is Claude Code's own), compact reminder

**Device code**:
The short name of the machine a session runs on (`studio`, `mbp`, `win`) — not the device it is watched from. Set once per device; a device without one shows `?`.
_Avoid_: hostname, device name

**Phase**:
What a session is doing now, as its Session title shows it: one of the values `global.md` lists. Each pipeline step has its Phase, but a Phase also covers work outside the pipeline.
_Avoid_: step, stage
