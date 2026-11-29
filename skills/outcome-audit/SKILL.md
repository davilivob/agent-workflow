---
name: outcome-audit
description: Run an Outcome audit of this repo, find features reworked after they merged, compare rework with how their specs were set up, look at the owner's habits, and put each recommendation to the owner through Triage.
disable-model-invocation: true
---

An **Outcome audit** (`CONTEXT.md`) looks back over what this repo built and ends with the owner's verdict on every recommendation, in a committed report the next audit compares against. Read `docs/agents/workflow.md`, `docs/agents/project.md` and `~/.claude/kit/skills/triage.md` first. Set the Session title's Phase to `audit`. Until section 7 it writes only in its own report directory; what changes beyond it is what the owner's verdicts say.

**In the kit**: this repo's git common dir is the one `~/.claude/kit` resolves to (`git rev-parse --git-common-dir` in both, resolved). Sections 4, 5 and 7 differ there.

## 1. Period and Claim

- **Previous audit**: `git log main -1 --grep='^\[outcome-audit\] report:' --format='%H %cI'`. Only `report:` at a line's start counts: other `[outcome-audit]` commits belong to the spec that built this skill, and a commit about the skill may quote the prefix mid-line. The Drift hook (`hooks/drift.cjs`, `outcomeNote`) dates the last audit by the same match: change both together. Read that commit's `report.md` and `metrics.json` (`git show --name-only <sha>` lists them, `git show <sha>:<path>` reads them), the dropped recommendations and their reasons above all.
- **Period**: from that commit to now; with none, the last 30 days.
- **Claim**: create `.scratch/outcome-audit-<YYYY-MM-DD>/` in `main`'s checkout (`git worktree list`, its first line) now. Until its `report.md` is committed it is the Claim, and `/next` lists it as probing. Already there with no committed `report.md`: another session is running an audit; stop and tell the owner. With a committed one: append `-2` (`-3`, ...).

Done when: the period, the previous audit (or none) and the directory are written in chat.

## 2. Features

Every feature merged in the period: each `.scratch/<slug>/spec.md` whose merge falls in it, and each Direct change whose last commit does: a `[<slug>]` prefix at a subject's start with no `.scratch/<slug>/spec.md`, other than the skill prefixes `workflow.md` **Commits** names and those `project.md` lists; its merge is its last commit. Also those merged in the 30 days before the period: their rework window reaches into it, and only signals inside the period count for them, so no two audits count the same rework.

- **Merge**: the first line of `git log main --first-parent --diff-merges=first-parent --reverse -s --format='%H %cI' -S'Status: done' -- .scratch/<slug>/spec.md`.
- **Files**: what the feature's own work changed, leaving out its `spec:`, `context:` and `run record:` commits and `.scratch/`, since those carry `CONTEXT.md`, ADRs and records nearly every feature touches: `git log <merge> --format='%H %s' --grep='^\[<slug>\]' | grep -vE '^[0-9a-f]+ \[<slug>\] (spec|context|run record):' | cut -d' ' -f1 | xargs git show --format= --name-only | grep -v '^\.scratch/' | sort -u`.
- **Setup**, from the spec as merged: `Merge:`, `Plan:`, `Execute:` (missing ones default as `workflow.md` step 2 says), Route (Direct, Inline for `Execute: inline`, SDD otherwise), size in KB (`git show <merge>:.scratch/<slug>/spec.md | wc -c`, over 1024). With a Run record for the slug in `docs/runs/`, its Model and Effort (a Batch run's: the slug's rows); without one, `—`. The audit runs the same without any Run record.

Done when: every feature has its merge, files and setup.

## 3. Rework

From git alone, so every device finds the same. Per feature:

1. **Named**: a commit after the merge (`git log <merge>..main -E --grep='(^|[^[:alnum:]-])<slug>([^[:alnum:]-]|$)'`), or a spec added after it (`git log <merge>..main --diff-filter=A --name-only -- '.scratch/*/spec.md'`) whose text names the slug as a word. Not rework: the feature's own branch commits, review fixes included (the range leaves them out, as ancestors of the merge); `[<slug>] run record: ...`; an OS-bound verification's pass or awaiting line; a mention that only builds on the feature, such as an `After:` or `Overlaps:` line. Open every candidate and keep it only when it changes or fixes what the feature built.
2. **Likely**: a commit of another slug, not already Named for this feature, within 30 days after the merge, that changes one of the feature's files. Kept apart from Named, with the files.

Over the period, for every spec, merged or not:

3. **Not landed cleanly**: a `- Batch run failed:` line added in the period to a spec's `## Comments`, on `main` or on a local branch named after its slug; a Run record of the period giving a slug `Result: manual` or `failed: ...`; with no Run record, a local branch named after a slug, not merged into `main`, with its last commit in the period, while the spec on `main` is not `done`: say whether its spec and branch show it stopped as `manual`, failed, or is still being executed (a Claim, not a signal).
4. **Reverted Self-applied**: a commit carrying a Self-applied prefix (`[specs-review]`, `[rule-audit]`, and any other `workflow.md` **Commits** or `project.md` names for a skill applying findings on its own), later reverted: the commits `git log main --grep='^Revert "\[' --format='%H %s'` lists whose prefix is one of those, each matched to the original by its `This reverts commit <sha>` line. Each with what it changed.

Done when: every feature has its signals, each Named one confirmed against its commit or spec.

## 4. Transcripts

Read on this device only; another device's transcripts are out of reach, and the report says so.

- **Which**: outside the kit, the `.jsonl` files under `~/.claude/projects/<dir>/`, where `<dir>` is the absolute path of `main`'s checkout with every character other than a letter, a digit or `-` replaced by `-`, and also `<dir>--claude-worktrees-*`; in the kit, every directory under `~/.claude/projects/`. Subagents' transcripts sit under `<session>/subagents/`. Only files modified since the earlier of the period's start and 30 days ago.
- **How**: with a script in the session's scratchpad; never read a transcript whole, they run to gigabytes. Owner messages: `run-record --prompts --session <id>` per top-level transcript prints each typed message, `(answer)` and slash command with its timestamp, cut to 80 characters; open the transcript around a line only when 80 characters cannot tell. Skill calls: the owner's `/<name>` (a user record carrying `<command-name>`, or, from the desktop app, whose text is `/<name>` itself) and the agent's `Skill` tool calls (`input.skill` of a `tool_use` named `Skill` in an assistant record, subagents' included). A name with `:` is a plugin's.
- **Corrections**: owner messages that correct what the agent did or understood. Each with its session, date, a short quote and what was misread; then grouped by the kind of thing misread.

Write in chat the device (its Device code, `~/.claude/device`), the projects read, and the span the transcripts cover (oldest to newest record read). No transcripts: say so; the corrections and section 5 are then "not seen".

Done when: the coverage is in chat and every correction found carries its session and quote.

## 5. Habits

- **Judged skills**: in the kit, its `skills/*/` and the third-party skills on `setup.sh`'s `KEEP` list; elsewhere, this repo's `.claude/skills/*/`. Never a plugin's.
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
- **與上次比較**: each `totals` figure beside the previous `metrics.json`'s; the first audit says there is none.
- **建議與裁決**: section 7's items.
- **沒看到的地方**: other devices, features with no Run record, anything a script could not parse.

`metrics.json` (a feature is reworked when it has a Named signal; `rework_rate` is reworked over features, 0 with none):

```json
{
  "date": "YYYY-MM-DD",
  "period": { "from": "<ISO>", "to": "<ISO>" },
  "transcripts": { "device": "<code or null>", "from": "<ISO or null>", "to": "<ISO or null>", "projects": 0 },
  "features": [
    { "slug": "", "merged": "<ISO>", "route": "direct|inline|sdd", "merge": "", "plan": "", "execute": "", "kb": 0,
      "model": null, "effort": null, "named": ["<sha or spec path>"], "likely": ["<sha>"] }
  ],
  "not_landed": [ { "slug": "", "kind": "batch_failed|manual|failed", "source": "<branch, spec or Run record>" } ],
  "totals": { "features": 0, "reworked": 0, "rework_rate": 0, "likely": 0, "batch_failed": 0, "manual": 0,
              "reverted_self_applied": 0, "corrections": 0 },
  "by": { "merge": { "<value>": { "features": 0, "reworked": 0 } }, "plan": {}, "execute": {}, "route": {}, "size": {}, "model": {}, "effort": {} }
}
```

Done when: both files are written and every figure in `report.md` matches `metrics.json`.

## 7. Recommendations

Draw every recommendation from sections 3 to 5, each drafted in full: the exact change and the file it lands in. Leave out one the previous report dropped for a reason that still holds.

- **Where it lands**, by when it is read: every project and every session, `global.md`; the pipeline, `workflow.md`; one skill, that skill; this repo only, `project.md`; a tool that misled, `docs/silent-failures.md`. `global.md`, `workflow.md` and the kit's skills are the kit's.
- **Every project**: look on purpose for what holds beyond this repo; each such recommendation is a Request to the kit.
- **Verdicts** (`triage.md` **Triage**), the recommended one first:
  - Apply, Request, Drop: Apply only for a change to this repo, complete, leaving nothing to decide; in the kit, the kit's files are this repo's.
  - A new skill: Request and Drop only, so a new skill always gets its grill; the Request goes to the repo the skill would live in.
  - A third-party skill's removal: Request to the kit, its `## Touches` naming `setup.sh`'s `KEEP` list, and Drop.

Lay out and ask as **Triage** says. Apply: commit it as `[outcome-audit] apply: <what>`, landing as `workflow.md` **Commits** says. Request: filed as `triage.md` says. Drop: its reason goes into the report.

Done when: every recommendation has the owner's verdict, and every Apply is committed and every Request filed.

## 8. Commit

Write each verdict into **建議與裁決**: Apply's commit short hash, Request's number and URL, Drop's reason. Then commit `report.md` and `metrics.json` together onto `main`, as `workflow.md` **Commits** says for work that is not a branch's own: `[outcome-audit] report: <date>, <n> features, rework <rate>`. That subject is the only one carrying `report:`: the Drift hook and the next audit's period date the last audit by it. The Claim ends with this commit. Push as `global.md` says.

Done when: the report commit is on `main` and the final message gives its path, the rework rate beside the previous one, and each verdict.
