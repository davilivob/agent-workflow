# Workflow

How work moves from an idea to `main` in this repo. Every session follows it; the owner's direct instruction in a session overrides it.

Everything that differs per project lives in `docs/agents/project.md`: `Worktree:`, the verification commands, what counts as production, what is always a design decision, and the project's own rules and lessons. Read both files before starting.

## When a grill applies

Anything with a design decision the owner has to make starts with a grill, then takes one of the **Routes** below to `main`. `project.md` lists changes that are always a design decision, including anything the owner said they want to try first; they always get a grill, not necessarily a spec.

**A technical decision is yours**: one that changes no existing behaviour — what the user or the owner can observe; in a repo of rules or docs the text itself is the behaviour, so changing it is never technical. Make it and give a one-line reason instead of asking. In a grill, write it into the round as "Decided: X, because Y", so the owner can overrule it; the reason lands where the work is recorded — the spec, or the commit message where there is none. A behaviour change is a design decision only while it leaves the owner something to choose; one the owner already gave in full (copy, a single value, a Proposal applied as written) or one already settled in a commit, spec or ADR leaves nothing. Removing text that only restates what a tool or another rule already does, or moving text without changing what it says, leaves nothing too.

**List the decisions first**: a request the owner makes in chat without asking for a grill — a bug fix included, once its cause is found — is judged for design decisions before its first change, in a line the owner reads, because a judgement made silently is the one the owner cannot catch. Not judged again: an answer within a grill in progress, the execution of a committed spec, an item the owner already gave a Triage verdict. None: say so with a one-line reason on the authorization line (**Say where the authorization came from**), and go ahead. Some: list each with your recommended answer (a layout drawn as **Draw the screen first** says), then ask one `AskUserQuestion` question on the whole request — As recommended (the change made with those answers, each decision and its reason in the commit message), Grill, Issue — and act only once answered. Grill starts a grill here; Issue lands as **"Later" lands in the same turn** says.

Do these without a grill (unlike Direct, which is grilled first); **List the decisions first** still applies to them:

- Bugs: use `diagnosing-bugs`; read `docs/silent-failures.md` first, if it exists, and when the problem may be no repo's own, search the Knowledge base too (`global.md`).
- Small changes with no design decision (copy, a single value).
  - **Ask first, even during a grill.** When the answer to a grill question settles a change too small to need a spec, first use `AskUserQuestion` to ask "do it now / put it in the spec", and act only once answered; do not announce it and then change and commit. This exemption only decides whether a spec is needed; it does not mean you may skip asking.
- Pure content writes, as `project.md` defines them.

## Routes

| Route | Spec | Plan | Who implements |
| --- | --- | --- | --- |
| **Direct** | none | none | the grill session itself, inline |
| **Inline** | yes, `Execute: inline` | none | a new session, inline |
| **SDD** | yes, `Execute: sdd` | yes or no | a new session, with `superpowers:subagent-driven-development` |

Only these three: subagents need a spec to work from (and would flood the grill session), and a plan exists only for subagents.

**Direct** only when all four hold:

1. It fits one branch and one merge.
2. It has no `After:` or `Overlaps:` relationship with any spec not yet merged.
3. It needs no plan, and the whole implementation, verification included, fits in the current session: a change with an OS-bound verification this device cannot run is never Direct.
4. The owner can accept the grill's decisions from the diff, without first reading a document.

Direct, step by step: pick a slug; commit what the grill wrote to `CONTEXT.md` and ADRs on `main` as `[<slug>] context: ...`; then do step 4 as `Execute: inline`, with no spec to set to `done` (give `code-review` the grill's decisions as its spec), and with the `Merge:` the owner chose in the grill's last round, written into the last commit's message. After the merge and wrap-up, or, at `Merge: manual`, the moment it stops, leave a **Run record** in place of step 4's, counted from the owner's reply to the grill's last round: `run-record --prompts` lists this session's owner messages, `(answer)` lines and slash commands included, with their timestamps; run `run-record --route direct --slug <slug> --since <that reply's timestamp> --result <merged|manual>` and commit the file it names on `main` as `[<slug>] run record: direct`. Interrupted halfway: write the spec to hand over, then continue as Inline or SDD.

## The pipeline

Step 1 is every Route's; steps 2–4 are Inline's and SDD's. One new session per step, except in a **Batch run** (`/drain`), where one session conducts every step of every spec, because a chain of sessions stalls partway through a long batch. When the specs a `/drain` would take were written in separate grills, run a **Specs review** (`/specs-review`) first: a recommendation, not a gate. It ends with a `[specs-review] reviewed:` commit, which `/drain` reads only to decide whether to suggest one. Sessions share nothing but files: whatever the next session needs to know goes into the spec. No handoff document, unless a session is interrupted halfway.

When one grill splits into several specs, or a new spec intersects another spec that has not merged yet, write the relationship at the top of the spec. A Direct change in progress counts too: a slug with a Claim but no spec. First decide which kind it is:

- **A real dependency**: this spec uses the other one's code, schema or decisions. Write `After: <slug>`. **Before writing its plan or starting it, confirm that one is already on `main`**: its spec there reads `Status: done` or carries an `Awaiting OS-bound verification` line; its `[<slug>] spec:` commit alone does not count. A Direct change, having no spec, is on `main` once its commits (`context:` and `spec:` ones aside) are and it has no Claim. `slugs <slug>` decides it: `onMain` reads `on main`. Anything else, `slugs` failing included: wait. One `After:` may name several, separated by commas, each with an explanation after it (`— …` or in parentheses).
  - **In another repo**: write `After: <owner/repo>#<n>`, the Issue filed there (see **Issues**). It counts as on `main` once its state, read through this repo's **Channel** (see **Issues**), is closed; `slugs` reads it for every spec that names one, under `waitsFor`. If the Channel fails, it is Unknown: never treat it as closed.
- **Only touching the same file**: not a dependency; do not queue because of it. Look at which parts of the file each spec will change, assess the merge-conflict risk, and write `Overlaps: <slug> — low|medium|high: <one-sentence reason>`:
  - **Low** (different blocks of the same file, each adding its own things): does not block; run in parallel; the note is enough.
  - **Medium** (both change the same block, but the intents are separable): does not block; run in parallel. Write the merge resolution in the spec: the spec that merges later resolves it, which part follows whom, and which verification to run after resolving.
  - **High** (both rewrite the same logic, or one changes a shape the other depends on): only this blocks; treat it as `After:`. Also write why the blocked one is the one that waits and not the other way round — e.g. the earlier one changes the foundation and the later one stacks on it only once; the earlier one is smaller and merging it first carries the least risk; the owner wants the earlier one sooner.

An old spec that only says "follows X" without saying which kind: judge it once by the rules above, then decide whether to wait.

1. **Grill**: `/grill-with-docs`. Updates `CONTEXT.md` and ADRs inline. A grill always lands in writing — a spec, an ADR, or (Direct) commit messages plus `CONTEXT.md` — never in chat alone (see **What is said in chat goes into its file**). In the last round the owner decides `Merge:` (auto, ask or manual); the agent states the Route and whether it needs a plan, with a one-line reason, and the owner may overrule.
   - **One decision per question**: each numbered question of a grill round puts one decision to the owner. Its technical sub-choices go into the round as "Decided"; two real decisions left are two questions, and one that hangs on the other waits for a later round.
   - **Draw the screen first**: a question whose answer changes where things sit on a screen the owner will see — what goes where, how parts stack, how they move together (a new component, a rearranged layout; not copy, a single value, a colour or a font size) — shows that screen before the owner answers. Draw it in the lightest form that answers the question: ASCII in the round or message that asks, for placement alone; a static HTML page sent with `SendUserFile` for proportions or parts moving together; the `prototype` skill to compare several layouts side by side. A screen that exists already is shown as it is now (a screenshot or ASCII) beside the proposal. The chosen layout lands as ASCII in the spec, or in the commit message where there is none; an HTML page or prototype is redrawn as ASCII for it. The HTML page stays in the session's scratchpad, never committed; a prototype goes where the `prototype` skill says, never onto `main`. The same holds for a decision listed under **List the decisions first** and for a Triage question.
   - **Restatement** (`~/.claude/kit/CONTEXT.md`): at most one unnumbered optional line at the end of a round, inviting the owner to retell in their own words the whole landscape, or the plan this round laid out, such as `🗺️ 選答：想用自己的話說一遍目前的全貌嗎？跳過也完全可以。` or `🗺️ 選答：想用自己的話說一遍這輪的規劃嗎？跳過也完全可以。` Offer it when the design tree has visibly changed (a branch closed, or several decisions settled in one round), when the round lays out a plan later decisions hang on (a design sketch, a multi-step approach; not a one-line recommended answer), and always in the last round. A skipped offer is left alone: the next round does not repeat it or press for it, and the agent posts no summary of its own in its place. Answer one as `global.md` says; a difference that is what the owner wants instead becomes a numbered question of the next round.
2. **Spec**: the owner runs `/to-spec`. Output is `.scratch/<slug>/spec.md`, headed by `Status: ready-for-agent`, `Merge: auto | ask | manual` (missing means `auto`), `Plan: yes | no` (missing means `yes`) and `Execute: sdd | inline` (missing means `sdd`; `inline` always goes with `Plan: no`); a spec grilled from an Issue also carries `Issue: #<n>`. Body in Traditional Chinese; template headings and `CONTEXT.md` terms stay in English as written in the glossary. **The owner reviews the spec**: once it is written, ask with `AskUserQuestion` whether to commit it (Commit, or 我再看看, which leaves it uncommitted while the owner reads); on Commit, one commit carries the spec, `CONTEXT.md` and any ADR: `[<slug>] spec: ...`.
3. **Plan**: `/superpowers:writing-plans .scratch/<slug>/spec.md`. Output is `.scratch/<slug>/plan.md`, not `docs/superpowers/plans/`. In English; the owner does not read it. Commit when written, without asking, on the branch it belongs to (see **Commits**).
   - **Write a plan only for a committed spec**: `slugs <slug>` says `"spec": "committed"`. A spec still sitting in the working tree means the owner is still reading it; a plan written now is wasted.
   - **Write a plan only once whatever `After:` (or `Overlaps: high`) names is on `main`**, as **A real dependency** says: every entry of `waitsFor` in `slugs <slug>` reads `on main`. A plan names exact files and code shapes; written against a dependency still on another branch, it goes stale when that one merges.
   - **A `plan.md` that already exists, committed or not, is someone else's**: stop and tell the owner; never overwrite it. An uncommitted one means another session is writing it.
   - **Claim it first**: once the spec is confirmed committed, and before invoking the skill, write `plan.md` containing the single line `Writing`, and do not commit it. Overwrite it with the full plan, then commit.
   - **Run record** (`~/.claude/kit/CONTEXT.md`): once `plan.md` is committed, run `run-record --route plan --slug <slug> --result planned` in `main`'s checkout, adding `--fixed <slug>` when this session corrected a fact in the spec, and commit the file it names straight onto `main` (see **Commits**) as `[<slug>] run record: plan`. `run-record` is in the kit's `bin/`, on PATH as `drift` is; it measures this session from its own transcript, so never write or edit a record by hand: when it fails (no transcript found), there is no record, and the report says so. A plan written inside a Batch run leaves none: the run's own record covers it.
   - A spec with `Plan: no` skips this step; step 4 works straight from the spec.
4. **Execute**: on a branch. The last commit sets the spec to `Status: done`, and, with `Issue: #<n>`, carries `Fixes #<n>` in its message. With an OS-bound verification awaiting (below), the verifying device's pass commit does both instead, so an Issue does not close before the verification.
   - `Execute: sdd`: `superpowers:subagent-driven-development`. Its built-in reviews are the review; do not also run `code-review`.
   - `Execute: inline`: the session implements it itself, then runs the `code-review` skill (Standards and Spec) against `main` before merging.
   - With `Worktree: yes` in `project.md`: **open a real worktree**, not a branch on the main checkout: `git worktree add .claude/worktrees/<slug> -b <slug> main`. None of this spec's commits lands on the main checkout; anything else goes as **Commits** says. Wrap-up: after merging, `git worktree remove .claude/worktrees/<slug>`, then confirm `git merge-base --is-ancestor <slug> main` and delete with `git branch -D <slug>`. Not `git branch -d`: it judges "merged" against the current checkout's HEAD, not `main`, so it refuses whenever it runs in a checkout that is not on `main`, such as another worktree. `project.md` lists anything else a worktree needs set up or removed.
   - With `Worktree: no`: branch on the main checkout, and work on one spec at a time. Delete the branch after merging.
   - `Merge: manual`: stop before merging, show the evidence (test output; screenshots for UI changes), merge when the owner says so.
   - `Merge: ask`: once verification has all passed, use `AskUserQuestion` to ask whether to merge; merge only on yes. In a Batch run it counts as `auto`: confirming the run answered it.
   - `Merge: auto`: merge locally only if every verification passed. Anything failed: treat as `manual`.
   - **OS-bound verification**: `project.md` marks a verification command that runs on one operating system only with `(windows)` or `(macos)` after it. When this device cannot run one: run every other verification; at the bottom of the spec, under `## Comments`, add one line per command it could not run, ``- Awaiting OS-bound verification (<os>): `<command>` ``, and leave the spec's `Status` not `done` (set it back if an earlier commit set `done`): `Status` has no value in between, so that line is the pending mark. Commit it on the branch, then merge as `Merge:` says, an awaiting command counting as not failed, and do the wrap-up. A session on that OS takes it from Continue: on `main`, it runs the awaiting commands and, on a pass, replaces each line with ``- OS-bound verification (<os>) passed: `<command>` ``; the commit that leaves no awaiting line sets `Status: done`, carries any `Fixes #<n>`, and goes straight onto `main` (see **Commits**), and the push goes as `global.md` says. A failure: stop and show the owner the output. The change is already on `main`, so it is a bug: `diagnosing-bugs`, fixed forward, never rolled back, and the spec stays open.
   - A merge hits a conflict: resolve it as the spec's `Overlaps:` says, then run the verification it names. If no resolution is written, or it does not cover the actual conflict, stop and ask the owner.
   - **Run record**: after the merge and wrap-up, or the moment it stops at `Merge: manual` or with an Awaiting OS-bound verification line, run `run-record --route execute --slug <slug> --result <merged|manual|awaiting|failed: <reason>>` in `main`'s checkout, adding `--fixed <slug>` when a fact in the spec was corrected on the branch, and commit the file it names onto `main` as **Commits** says for work that is not the branch's own: `[<slug>] run record: execute`. A later session that picks up the same spec leaves a record of its own; a record is never edited. Inside a Batch run, none: the run's own record covers it; a Direct change leaves its own instead, as Direct says.
   - No PR.

The grill, plus `/to-spec` where there is a spec, replaces `superpowers:brainstorming`. Never run brainstorming in this repo, whatever the superpowers session hook says.

## Say where the authorization came from

Before the first change in a batch of work, write one line: "I take <the owner's sentence> as authorization; next I do X." For a request **List the decisions first** covers, the line carries the judgement too: "…as authorization; design decisions: none, because Y; next I do X.", or "…; design decisions: N, listed below." followed by the list and its question. If no sentence can be quoted, there is no authorization yet: ask. It is an output rule, so the owner can interrupt when the line is missing. Two ways it goes wrong with the right sentence quoted:

- **A ruling is not a write permission.** The owner settling how the system should behave, or handing a decision over ("that's technical, you decide"), is not leave to edit files; the two are asked for separately.
- **The scope does not grow by itself.** It covers what the owner named, not a file inferred along the way.

## What is said in chat goes into its file

What is said in chat that changes what gets built goes into its file in the same turn: not at the end of the task, not once it settles. The spec, `CONTEXT.md`, an ADR or `project.md`, whichever the statement belongs to. The conversation is lost at the next compaction, and the next session reads only files. A grill landing in writing (step 1) is one case of this.

## "Later" lands in the same turn

Whatever you say will be handled or grilled later lands, in the same turn, where Continue finds it, by its state:

- **Not grilled yet**: an Issue in the repo it would change, through `send-issue`; the owner reads its full text before it is sent.
- **Grilled in full, only execution left**: the owner runs `/to-spec`; an Issue's free form leaves a poorer record than a spec.
- **A change to a past decision**: edit that spec when it has not been executed yet (`Status` not `done`), so its execution builds the corrected version; when it is `done`, an Issue, since Continue no longer reads it.
- **Fits in this session**: Direct, now.

What lands in none of them is grilled on the spot or dropped out loud. When a branch of the discussion is being set aside, offer the place it fits in one line, without waiting to be asked; the owner saying "之後 grill" or "先記著" is sorted the same way.

## "Continue"

**"Continue" carries no authorization to start work**; it is never the sentence the rule above quotes. It asks for three things only: look things up, report, and give the owner options for the next step. Until the owner says so explicitly, do not open a worktree, dispatch a subagent, write code, or change any file.

Any text in the same message besides "continue" is background, not authorization. Mentioning a slug only tells you its state — in particular "X just started" means **leave X alone**; it belongs to another session, and you are not being asked to take it over. If you cannot tell what it wants, ask; do not pick something and start.

Run `slugs` (the kit's `bin/`, on PATH with `run-record`) and report the eight groups from what it prints, the last from this repo's issues. It reads this repo's committed specs, Claims and Issues, the same from any worktree, and changes nothing. The definitions below are the source and `slugs` carries them out: where the two differ, that is a bug in `slugs`, to report. `slugs` failing or not found makes the whole result Unknown: give its reason and stop, never look the groups up by hand.

A slug's **Claim** is the trace that a session is working on it; a Claim with no spec is a Direct change or a probe and goes under In progress too. The kinds, the first that fits winning in the order executing, writing the plan, queued, probing:

- Writing the plan: `.scratch/<slug>/plan.md` exists but is not committed.
- Executing: `.claude/worktrees/<slug>` is a worktree on a branch (a probe's is detached, and not this kind), or a local branch named `<slug>` exists, `main` aside.
- Queued in a Batch run: `<slug>` is a line of `.scratch/batch-run` in the main checkout, and that file is not committed. `/drain` writes it on start and deletes it at the end.
- Probing: the main checkout has `.scratch/<slug>/` with no spec and no committed `report.md`, and the slug starts with `soak-tune-`, `ux-probe-`, `outcome-audit-` or `arch-audit-` (any other such directory is old notes, not a Claim). A `/soak-tune` or `/ux-probe` is running there or waits for its next night, or an `/outcome-audit` or `/arch-audit` is running there.

The groups:

- **In progress**: slugs with a Claim, and only here, in none of the other groups. Say which kind (writing the plan, executing, queued in a Batch run, or probing) and how long since it last moved: the stub's or `.scratch/batch-run`'s modification time, the branch's last commit, or the newest modification time of a file in a probing slug's directory. Never judge a Claim stale yourself; report the time and let the owner decide whether to take it over.
- **Needs a plan**: specs with `Status: ready-for-agent`, `Plan: yes` (or none written), no `plan.md` in the directory, and whatever `After:` (or `Overlaps: high`) names is already on `main`.
- **Ready**: `Status: ready-for-agent`, has `plan.md` (or `Plan: no`), no `Awaiting OS-bound verification` line, and whatever `After:` (or `Overlaps: high`) names is already on `main`. Low or medium `Overlaps:` still count as Ready; note after them whom they overlap and at what risk.
- **Blocked**: would be Needs a plan or Ready, but what `After:` (or `Overlaps: high`) names is not on `main` yet; say which one it waits for, whether it is a real dependency or a high conflict risk (`kind`: `after` or `overlap-high`), and whether it still needs a plan. What cannot be read goes here too, marked Unknown, with its original text: an `After:` that is not a slug or an Issue or names nothing that exists, an `Overlaps:` with no risk, an `After:` Issue whose state is Unknown. Two specs each `Overlaps: high` on the other: the one whose `After:` names the other waits; with neither, both are Blocked, waiting for each other.
- **Status unclear**: specs whose `Status` is none of `ready-for-agent`, `done` and `wontfix`, or missing; say what it reads. Never work to do until the owner settles it. `done` and `wontfix` are finished and in no group.
- **Awaiting OS-bound verification**: specs on `main` with `Status` not `done` or `wontfix` and an `Awaiting OS-bound verification (<os>)` line, on every device, here and in no other group. One line each: slug, the awaiting commands, and whether this device can run them.
- **Awaiting disposition**: probe reports on `main` whose `## 處置` is the single line `待處置`; a `無建議` report is never listed. One line each: slug, the report commit's date, and the number of items under 建議. Picking one runs its Disposition (`~/.claude/kit/skills/unattended-run.md` **Disposition**). Probing stays as it is: a slug with a committed `report.md` is not Probing.
- **Issues**: the open Issues in this repo, read through its **Channel** (see **Issues**). One line each: number, date opened, its `From:` and the first sentence of its `## What`. If the Channel fails, only this group is Unknown (`issues.unknown`), never empty, and carries what `channel` printed, the login commands included. An Issue the owner picks gets a Triage (see **Issues**). An open Issue with a `Fixes #<n>` commit on local `main` (`applied`) is listed as `applied, awaiting push` and not offered for Triage.

One line each: slug, one sentence on what it is, `Merge:`. Whatever another session is already working on goes under In progress: a Claim, or the owner saying so. Start only after the owner picks.

## Issues

An **Issue** is a GitHub or Gitea issue filed in a repo, asking it to change something, from another repo or from the repo itself (anything the owner set aside for later); a **Proposal** is an Issue to the kit. It lives in the repo it asks to change, so filing one commits nothing anywhere. File one with `send-issue` (the owner runs `/send-issue`, or the agent invokes it itself): the owner sees its title and full body, and agrees, before it is sent — at its own review, or at the Triage question that laid out its draft.

A repo's **Channel** is the CLI its issues are read and written through, the only one used, never falling back to the other: `gh` when origin is on `github.com`, otherwise `tea` (a **Gitea**), with the `tea` login whose URL is that host. The kit's `channel` command (`bin/`, on PATH with `run-record`) implements it, and every Issue operation goes through it, never through `gh` or `tea` typed by hand. It fails as Unknown — the CLI not installed or not logged in, no matching login, offline, no access, no origin, and `channel` itself not found — never as an empty list or a closed Issue. For no matching login it prints the login commands: hand them to the owner, who types the token (`--insecure` only if the owner says the host's certificate is not trusted).

An Issue the owner picks (from Continue, or by its number) gets a **Triage** first, as `~/.claude/kit/skills/triage.md` says, offering Apply, Grill, Issue and Drop, one holding a Design decision recommended Grill first and Issue second (overriding its **Default**: the owner picked it and is here); its why is what the source repo ran into. For an Issue, the verdicts are:

- **Apply**: no design decision for the owner, so it is a small change the grill rule exempts. Pick a slug as for Direct and make the change as usual, with verification and no spec. The last commit's message carries `Fixes #<n>`, so the Issue closes when that commit is pushed to the default branch (see `global.md` for when to push).
- **Grill**: grilled in this session straight away, as `triage.md` says; several Grill picks one after another, once every Triage question is answered. It closes the Issue as it lands: through its spec's `Issue: #<n>` (step 4), through `Fixes #<n>` in a Direct change's last commit as Apply's, or, decided not to be done, as Drop does, with the owner's reason. Set aside by the owner before its last round: comment on the Issue with the Issue verdict's command, listing what is settled, each with its commit's short hash, and what is still open; the Issue stays open.
- **Issue**: the comment marking it for a grill, written to a file: `channel comment <n> --body-file <file>`. The spec its grill writes carries `Issue: #<n>`.
- **Drop**: the owner's reason written to a file: `channel close <n> --body-file <file>`. The owner's pick is the consent to close it.

## Spec and Plan

- **Spec**: the decision record of one feature: what, why, what was decided, how it is verified. The only document the owner reviews. Direct has none; the owner accepts the diff instead.
- **Plan**: the ordered task list derived from the spec, for subagents.
- A **slug** is ASCII only: letters, digits and `-`, in English kebab-case (`_` and `.` pass too). `run-record` refuses any other, and it runs only after the merge.
- One spec, one branch, one merge. If it does not fit one branch, split it into two specs during the grill.
- New features take a Route above; no tickets. `project.md` says what happens to any older tickets.
- **Deleting a `.scratch/<slug>/` directory** as done or overtaken: first name, for each decision in it, the spec, doc or commit that now carries it, and list every decision with no such home when asking the owner to approve the deletion; the owner decides whether each one moves or is dropped. A one-line summary such as "overtaken by X" is not that check.
- **Merging two specs** into one, as a Specs review may: `Plan:` is `yes` if either is; `Execute:` is `sdd` if either is; `After:` and `Overlaps:` are the union of both, minus those naming each other; every other spec's `After:` or `Overlaps:` naming the merged-away one now names the merged one; both `Issue:` lines stay; `Merge:` is asked of the owner. The merged-away `.scratch/<slug>/` is deleted under the rule above.

## When the spec turns out wrong

- Wrong about a fact (it misdescribes the existing code): the plan session fixes the spec in the same commit as the plan and says so in the message.
- A decision has to change: stop and ask the owner. Small: the owner decides in chat, then edit the spec. Large: back to a grill.
- The executing session never changes a decision in the spec on its own.

## Commits

- On `main`, commit only what passed verification, an awaiting OS-bound verification aside (step 4). Leave failing work uncommitted and say so. Task commits on a worktree branch are exempt.
- `git add` only the files this session touched. Mention anything else left uncommitted in the working tree; do not touch it.
- **A commit lands only on the branch of the work it belongs to.** What belongs to the work a branch was opened for — its code, and corrections to its own spec found while executing — stays on that branch and reaches `main` with the merge. Anything else goes onto `main` at once, without asking: another spec's plan, a lesson for `project.md`, a `docs/silent-failures.md` entry, an ADR, a `CONTEXT.md` term, a rule. Check first with `git branch --show-current`. Not on `main`: open `git worktree add .claude/worktrees/<name> -b <name> main` and commit there; then, in that worktree, `git merge main`, and bring `main` forward to it. If `git worktree list` shows a checkout on `main`, run `git -C <that checkout> merge --ff-only <name>` (its files move with it, and it refuses rather than touch uncommitted work there); if none is on `main`, `git fetch . <name>:main` (no checkout moves).
- Prefix: `[<slug>]` for a feature — the full `.scratch/` directory name, or the slug picked for a Direct change. A commit a skill makes on its own carries the prefix that skill names (`[specs-review]`, `[rule-audit]`, `[batch-run]`, `[outcome-audit]` and `[arch-audit]` are each written in their own skill); `project.md` lists any other prefixes; none otherwise. A skill's Self-applied commits carry the verb `self-applied:` (rule-audit: `delete:`, `trim:`, `keep:`; drain's Join check: `[batch-run] join check:`) and a filled probe report `disposition:`. Code that looks for one skill's commits matches the prefix together with that skill's own verb (e.g. `[outcome-audit] report:`), because the spec implementing a skill often takes the prefix's name as its slug.

## Owner boundary

The rules that production writes and SSH belong to the owner, and when and what you push, are in `global.md`. `project.md` lists exactly what counts as production and which operations are whose; its `## Sync` declares the Push policy, including whether `git push` stays the owner's, and the Pull policy.

**Deploy paths**: where a push to `main` deploys automatically, the deploy triggers on an allowlist of the paths that reach production (GitHub Actions `on.push.paths`, GitLab `rules:changes`), never on the whole branch and never on a denylist. This workflow commits specs, plans, ADRs, `CONTEXT.md` and `project.md` straight to `main`: without an allowlist each of those pushes redeploys for nothing, and a denylist misses every new docs or spec directory. `project.md` names the Deploy paths in that push's owner-boundary entry, and may override this rule for its repo. A change that makes the build use a new path adds it to the allowlist and to `project.md` in the same commit. Editing the deploy config is an ordinary change; the push stays as `project.md` says.

Before you push `main` (`global.md`), compare the files the push carries, `git diff --name-only --no-renames @{u}..HEAD` (a rename lists both paths, as the deploy trigger sees it), with `project.md`'s Deploy paths, matched as the deploy config matches them (GitHub Actions `paths`: `**` crosses directories, a `!` path excludes). Any match: first `AskUserQuestion`, listing the matching files, the Deploy paths they match, and what the owner-boundary entry says the push deploys to; push only on yes (the Guard then does as the Push policy says), and on no do not push, and say in the report that `main` has commits not yet pushed. No match, or no Deploy paths: push as `global.md` says, with no question. The Guard does not read Deploy paths, so even under `Push: auto` this question is yours to ask. A Batch run does not ask it: the push choice made when the run was confirmed answers it.

**After the push**: a push you made that touched Deploy paths and went through gets a **Deploy check**, and on success a **Production check**. None for a push refused, one the owner said no to, or one the owner made. Do not report the work as done until the Deploy check, and the Production check where one runs, have concluded; do other work meanwhile.

- **Deploy check**: in the background, find every GitHub Actions run of the pushed head SHA (`gh run list --commit <sha> --json databaseId,workflowName,status,conclusion,url`; the commits before it trigger none, and runs take a moment to appear) and watch them to a conclusion (`gh run watch <id> --exit-status`). It succeeds only if every run concludes `success`. Still running after 20 minutes, or `gh` failing (not logged in, offline): Unknown, never a success.
- **Production check**: only after a successful Deploy check, and only when the owner-boundary entry names a Production URL; once per URL. In the built-in browser, as a visitor: the page loads (a client-rendered app is blank until its script runs: wait for it to render before judging), the console shows no error, take a screenshot. If this push changed something visible (copy, UI, a new page), find it on the live site. A page that does not load: retry for about a minute before calling it a failure. Reads only: GET, browsing and following links; never sign in, submit a form, write anything, or SSH to the host. A page behind a sign-in: check what is public and say what was not checked; the 401 its gate logs is not an error, but only on a page that needed a sign-in before this push.
- **Report**: one line each, the Deploy check's with its run URLs; screenshots go to the owner with `SendUserFile`. A successful Deploy check with no Production URL in the entry (neither a URL nor `no Production URL`): a line saying the Production check was skipped and `/sync-workflow` adds one. The results go in the report only, never into the spec or any file.
- **On failure**: a failed Deploy check reports the failing step and a summary of its log (`gh run view <id> --log-failed`); a failed Production check, its screenshot and console output. Then start finding the cause locally with `diagnosing-bugs`, never touching production. Re-running a deploy (`gh run rerun`, `workflow_dispatch`) is a deploy: ask first with `AskUserQuestion`, as before a push, and offer it on your own only when the failure looks transient (a registry timeout). Never roll back: that is the owner's.

The boundary is this agreement, not whatever the permission classifier allows on a given day. Never attempt what belongs to the owner. When a command that belongs to you is declined, say "this command was declined", quote the refusal, and hand over that exact command; never say "I have no permission". Hand over only a command that was itself run and declined: never one because a different command was declined earlier, or because it might be. Step 4's wrap-up (`git worktree remove`, deleting the branch) is yours like any other.

Handing over an owner command: when the work is done, read the Terminal panel with `read_terminal` first to see which shell the owner's terminal runs, and write each command for that shell, not for your own Bash tool: its paths, its syntax, and a fenced block tagged with its name (` ```bash `, ` ```powershell `). One command per block, no prompt, no output inside, `cd` to the repo first if the session sits in a worktree. The desktop app turns that block into a Run button in the Terminal panel. Once the owner has run it, read the output with `read_terminal` and report what it says — don't ask them to paste it.

## Project lessons

A lesson learned about this project goes into `docs/agents/` (usually `project.md`), not into memory, and onto `main` at once (see **Commits**). Memory holds only what is specific to one device, such as a local path, because memory does not travel to the owner's other machines.

A correction from the owner goes where it belongs — `project.md`, `docs/silent-failures.md`, or a suggested Proposal (below) — in the same reply that acts on it, never once the owner says to remember it: by then it is forgotten.

A lesson about the workflow itself (this file, a kit skill, the Guard) belongs to the kit, `~/.claude/kit`, which a session outside it never edits. When one surfaces, say so in one line and offer to file it to the kit, a Proposal, through `send-issue`; the owner decides at its review whether it is sent.

A **silent failure** — a toolchain or environment failure that cost more than half an hour and whose message pointed at the wrong cause, or said nothing — goes into `docs/silent-failures.md`, not into `project.md`: a lesson says how to work, this says how a tool misleads. One entry each: the toolchain and its version, what you see, what it actually was, how to tell, what to do; a symptom index at the top, updated with each entry. A wrong lead is recorded as one, so nobody follows it twice. The project's own code does not go here. A resolved entry stays, marked with the version or change that resolved it. Not a diary, not a changelog. Write an entry without asking and put it on `main` at once (see **Commits**); create the file with its first entry.
