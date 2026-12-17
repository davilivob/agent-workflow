---
name: outcome-audit
description: Run an Outcome audit of this repo, find features reworked after they merged, compare rework with how their specs were set up, look at the owner's habits, and give each recommendation a Disposition. Use only when the owner typed /outcome-audit or picked it for this repo from the Overview; a reminder that it is due is not enough. It audits the current repo only: for one picked for another repo, use the overview skill.
---

An **Outcome audit** (`~/.claude/kit/CONTEXT.md`) looks back over what this repo built and ends with an outcome for every recommendation, in a committed report the next audit compares against. Read `docs/agents/workflow.md`, `docs/agents/project.md` and `~/.claude/kit/skills/triage.md` first. Set the Session title's Phase to `audit`. Until section 7 it writes only in its own report directory; what changes beyond it is what its Disposition says.

**In the kit**: this repo's git common dir is the one `~/.claude/kit` resolves to (`git rev-parse --git-common-dir` in both, resolved). Sections 4, 5 and 7 differ there.

## 1. Period and Claim

- **Previous audit**: `git log main -1 --grep='^\[outcome-audit\] report:' --format='%H %cI'`. Only `report:` at a line's start counts: other `[outcome-audit]` commits belong to the spec that built this skill, and a commit about the skill may quote the prefix mid-line. The Drift hook (`hooks/audit-due.cjs`, `outcomeNote`) dates the last audit by the same match: change both together. Read that commit's `report.md` and `metrics.json` (`git show --name-only <sha>` lists them, `git show <sha>:<path>` reads them), above all the dropped recommendations with their reasons, and those its 處置 sent to an Issue.
- **Period**: the commits `<from>..main`, where `<from>` is the previous `metrics.json`'s `period.main`, the `main` commit that audit started at, so commits that landed while it ran are not lost; a `metrics.json` without that field: the previous audit's commit. Anything dated counts from `<from>`'s commit time to now. With no previous audit, or when the owner typed `/outcome-audit full` (the previous audit is still read), a **Whole-repo period**: find the **Merge** (section 2) of every spec on `main` whose `Status` is `done`, and `<from>` is the first parent of the earliest by commit date, so that merge is in the period too. With no such spec it is not a Whole-repo period but the last 30 days. Note `git rev-parse main` now: it is this audit's `period.main`.
- **Claim**: create `.scratch/outcome-audit-<YYYY-MM-DD>/` in `main`'s checkout (`git worktree list`, its first line) now. Until its `report.md` is committed it is the Claim, and `/next` lists it as probing. Already there with no committed `report.md`: another session is running an audit; stop and tell the owner. With a committed one: append `-2` (`-3`, ...).

Done when: the period, the previous audit (or none) and the directory are written in chat.

## 2. Features

Every feature merged in the period: each `.scratch/<slug>/spec.md` whose merge falls in it, and each Direct change whose last commit does: a `[<slug>]` prefix at a subject's start with no `.scratch/<slug>/spec.md`, other than the skill prefixes `workflow.md` **Commits** names and those `project.md` lists; its merge is its last commit. Also, except in a Whole-repo period, those merged in the 30 days before the period: their rework window reaches into it, and only signals inside the period count for them, so no two audits count the same rework.

- **Merge**: the first commit `git log main --first-parent --diff-merges=first-parent --reverse -s --format='%H %cI' -G'^Status: done' -- .scratch/<slug>/spec.md` lists whose spec has `Status: done` in its header, the lines before the first `## ` heading: `git show <sha>:.scratch/<slug>/spec.md | tr -d '\r' | sed '/^## /,$d' | grep -m1 '^Status:' | grep -qE '^Status:[[:blank:]]*done[[:blank:]]*$'`. Only the header counts, because a spec may quote that line in its text. `lib/spec.cjs`, which the Drift hook, `run-record` and `slugs` use, reads the header the same way: change both together. A commit that brings `main` into another branch, its subject (`git log -1 --format=%s <sha>`) matching `grep -qiE "^(\[[^]]+\] )?merge ((remote-tracking )?branch '(origin/)?main'|main([ :]|$))"`, is not the Merge: `main` was fast-forwarded to that branch (`workflow.md` **Commits**), so its first parent is the branch and `main`'s own line goes on from its second. Search again with `<sha>^2` in place of `main`, until the subject no longer matches.
- **Files**: what the feature's own work changed, leaving out its `spec:`, `context:` and `run record:` commits and `.scratch/`, since those carry `CONTEXT.md`, ADRs and records nearly every feature touches: `git log <merge> --format='%H %s' --grep='^\[<slug>\]' | grep -vE '^[0-9a-f]+ \[<slug>\] (spec|context|run record):' | cut -d' ' -f1 | xargs git show --format= --name-only | grep -v '^\.scratch/' | sort -u`.
- **Not a Direct change**, though its prefix fits: a probe, whose `.scratch/<slug>/` on `main` has a committed `report.md` or `progress.md` (a probe between nights has only the latter, `unattended-run.md` **Nights**); and a slug whose Files is empty, such as a grill split into other slugs' specs, which built nothing under its own.
- **Setup**, from the spec as merged: `Merge:`, `Plan:`, `Execute:` (missing ones default as `workflow.md` step 2 says), Route (Direct, Inline for `Execute: inline`, SDD otherwise), size in KB (`git show <merge>:.scratch/<slug>/spec.md | wc -c`, over 1024). With a Run record for the slug in `docs/runs/`, its Model and Effort (a Batch run's: the slug's rows); without one, `—`. The audit runs the same without any Run record.

Done when: every feature has its merge, files and setup.

## 3. Rework

From git alone, so every device finds the same. Per feature:

1. **Named**: a commit after the merge (`git log <merge>..main -E --grep=<pattern>`), or a spec added after it (`git log <merge>..main --diff-filter=A --name-only -- '.scratch/*/spec.md'`) whose text matches the same pattern (`grep -E`). A slug with a `-` matches as a word: `'(^|[^[:alnum:]-])<slug>([^[:alnum:]-]|$)'`. A slug without one is a single word (`web`, `rereview`) that turns up in ordinary text, so it matches only as `[<slug>]`, `` `<slug>` `` or after a `/`, as in `/<slug>` (a slash command) and `.scratch/<slug>`; a ``Reworks: `<slug>` `` line (`workflow.md` **Commits**) matches either way: ``'\[<slug>\]|`<slug>`|/<slug>([^[:alnum:]-]|$)'``. Not rework: the feature's own branch commits, review fixes included (the range leaves them out, as ancestors of the merge); `[<slug>] run record: ...`; an OS-bound verification's pass or awaiting line; a mention that only builds on the feature, such as an `After:` or `Overlaps:` line. Open every candidate and keep it only when it changes or fixes what the feature built.
2. **Likely**: another slug with a commit, not already Named for this feature, within 30 days after the merge, that changes one of the feature's files. One entry per slug, with the files, however many commits it took. The commits whose subject has no `[...]` prefix, merge commits and those already Named for this feature aside, count together as one such slug, `(no prefix)`, listed with their short hashes. With 10 or more features in section 2, leave out the shared files, those more than a quarter of them have in their **Files**, which would drown the rest. Kept apart from Named.

Over the period, for every spec, merged or not:

3. **Not landed cleanly**: a line starting `- Batch run failed` followed by `:` or ` (` (a date may come before the colon) added in the period to a spec's `## Comments`, on `main` or on a local branch named after its slug; a Run record of the period giving a slug `Result: manual` or `failed: ...`; with no Run record, a local branch named after a slug, not merged into `main`, with its last commit in the period, while the spec on `main` is not `done`: say whether its spec and branch show it stopped as `manual`, failed, or is still being executed (a Claim, not a signal).
4. **Reverted Self-applied**: an original commit is one whose subject matches `^\[[^]]+\] (self-applied|delete|trim|keep|join check):`, plus, from before `self-applied:` existed, a `[specs-review]` commit other than `reviewed:`. Later reverted: the commits `git log main --grep='^Revert "\[' --format='%H %s'` lists that revert one of those, each matched to the original by its `This reverts commit <sha>` line. Each with what it changed.

Done when: every feature has its signals, each Named one confirmed against its commit or spec.

## 4. Transcripts

Read on this device only; another device's transcripts are out of reach, and the report says so.

- **Which**: `transcripts list`, `transcripts prompts` and `transcripts skills` (the kit's `bin/`, on PATH as `run-record` is), each run in this repo with `--since <the earlier of the period's start and 30 days ago, as an ISO date>`; in the kit, each with `--all` too, which covers every project on the device. `list` prints the top-level transcripts read.
- **How**: from those commands' output alone; never write a script that reads transcripts, and never read a transcript whole, they run to gigabytes. `prompts` prints each Owner message (`~/.claude/kit/CONTEXT.md`) once, oldest first, with its timestamp and session id, cut to 80 characters (`(answer)` before an answer, a slash command as `/<name> <args>`); open that session's transcript around a line only when 80 characters cannot tell. `skills` prints how often each skill was called, `owner` for the owner's slash commands and `agent` for the agent's Skill calls, subagents' included. A name with `:` is a plugin's.
- **Corrections**: Owner messages that correct what the agent did or understood. Each with its session, date, a short quote and what was misread; then grouped by the kind of thing misread.

Write in chat the device (its Device code, `~/.claude/device`), the projects read (the distinct directories of `list`'s paths), and the span the transcripts cover (the first and last timestamp `prompts` printed). No transcripts: say so; the corrections and section 5 are then "not seen".

Done when: the coverage is in chat and every correction found carries its session and quote.

## 5. Habits

- **Judged skills**: in the kit, its `skills/*/` and the third-party skills on `setup.sh`'s `KEEP` list; elsewhere, this repo's `.claude/skills/*/`. Never a plugin's.
- **Windows**: section 4's run may reach further back, and `skills` prints totals only, so run `transcripts skills --since <14 days ago>` for Unused and `transcripts prompts --since <30 days ago>` for Repeated, with `--all` in the kit as there.
- **Unused**: a judged skill invoked neither by the owner nor by the agent in the last 14 days.
- **Repeated**: one kind of request the owner typed out 3 or more times in the last 30 days that no skill covers (look in `~/.claude/skills`, the plugins' under `~/.claude/plugins/cache/*/*/*/skills/`, and this repo's `.claude/skills`). Outside the kit, only requests made in this repo's sessions.
- Every item carries its counts: invocations per judged skill, owner's and agent's apart, with the date of the last; occurrences per request, with their dates. The owner judges by the numbers; the thresholds only pick what to show.

Done when: every judged skill has its counts, and every repeated request its dates.

## 6. Report

Write two files in the directory.

`report.md`, its body in Traditional Chinese, these sections in this order:

- **範圍**: the repo and commit; the period; in the kit or not; the transcripts' device, projects and span; the previous audit.
- **重改**: one row per feature: slug, merge date, setup, and its signals (Named with the commit or spec, Likely with the files). Then what did not land cleanly, the reverted Self-applied commits, and the corrections by kind.
- **對照**: the rework rate per value of `Merge:`, `Plan:`, `Execute:`, Route, size (`<4 KB`, `4–8 KB`, `>8 KB`), model and effort. A value with fewer than 5 features says 樣本不足 and draws no conclusion.
- **習慣**: section 5's items with their counts.
- **與上次比較**: each `totals` figure beside the previous `metrics.json`'s; the first audit says there is none; one run with `full` after another audit still shows them, with a line that the two periods differ, so the figures do not compare.
- **處置**: filled as `~/.claude/kit/skills/triage.md` **處置** says: section 7's items, one line each.
- **沒看到的地方**: other devices, features with no Run record, the shared files Likely left out, anything a script could not parse.

`metrics.json` (a feature is reworked when it has a Named signal; `rework_rate` is reworked over features, 0 with none; `totals.likely` is the Likely entries, slugs and `(no prefix)`, summed over features):

```json
{
  "date": "YYYY-MM-DD",
  "period": { "from": "<ISO>", "to": "<ISO>", "main": "<sha of main when this audit started>" },
  "transcripts": { "device": "<code or null>", "from": "<ISO or null>", "to": "<ISO or null>", "projects": 0 },
  "features": [
    { "slug": "", "merged": "<ISO>", "route": "direct|inline|sdd", "merge": "", "plan": "", "execute": "", "kb": 0,
      "model": null, "effort": null, "named": ["<sha or spec path>"], "likely": ["<slug>"] }
  ],
  "not_landed": [ { "slug": "", "kind": "batch_failed|manual|failed", "source": "<branch, spec or Run record>" } ],
  "totals": { "features": 0, "reworked": 0, "rework_rate": 0, "likely": 0, "batch_failed": 0, "manual": 0,
              "reverted_self_applied": 0, "corrections": 0 },
  "by": { "merge": { "<value>": { "features": 0, "reworked": 0 } }, "plan": {}, "execute": {}, "route": {}, "size": {}, "model": {}, "effort": {} }
}
```

Done when: both files are written and every figure in `report.md` matches `metrics.json`.

## 7. Disposition

Draw every recommendation from sections 3 to 5, each drafted in full: the exact change and the file it lands in. Every one goes through the Disposition of `~/.claude/kit/skills/triage.md` (**Previous report**, **The tree**, **Deciding "no Design decision"**, **Issues of branches 1 and 3**, **Default**, **Lowest tier**, **處置**); it is not restated here. The previous report's Drops and Issues are already read in section 1: leave them out as `triage.md` **Previous report** says.

- **Where it lands**, by when it is read: every project and every session, `global.md`; the pipeline, `workflow.md`; one skill, that skill; this repo only, `project.md`; a tool that misled, `docs/silent-failures.md`. `global.md`, `workflow.md` and the kit's skills are the kit's.
- **Every project**: look on purpose for what holds beyond this repo; each such recommendation is an Issue to the kit (the tree's branch 1).
- **Self-applied commits**: `[outcome-audit] self-applied: <what>`.
- **Verdicts** Triage offers: Apply, Issue, Drop, no Grill (this narrows the tree's Triage). An item holding a Design decision is recommended Issue. A new skill: Issue (to the repo it would live in) or Drop. A third-party skill's removal: Issue to the kit, its `## Touches` naming `setup.sh`'s `KEEP` list, or Drop. Apply commits: `[outcome-audit] apply: <what>`.
- **Lowest tier**: a recommendation drawn from a single signal.

Done when: every recommendation has an outcome, every Self-applied and Apply is committed, and every Issue is filed or drafted as `triage.md` says.

## 8. Commit

Write each outcome into **處置** as `triage.md` says. Then commit `report.md` and `metrics.json` together onto `main`, as `workflow.md` **Commits** says for work that is not a branch's own: `[outcome-audit] report: <date>, <n> features, rework <rate>`. That subject is the only one carrying `report:`: the Drift hook and the next audit's period date the last audit by it. The Claim ends with this commit. Push as `global.md` says.

Done when: the report commit is on `main` and the final message gives its path, the rework rate beside the previous one, and each outcome, with a word that any Self-applied change can be reverted on the owner's word.
