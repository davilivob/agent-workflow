---
name: arch-audit
description: Run /improve-codebase-architecture's exploration and HTML report, then give every deepening candidate a Disposition and commit a report the next run reads.
disable-model-invocation: true
---

`/arch-audit` wraps `/improve-codebase-architecture` so every candidate it finds gets an outcome and the next run knows what was decided. Read `~/.claude/skills/improve-codebase-architecture/SKILL.md` (the **upstream skill**) and do its **1. Explore** and **2. Present candidates as an HTML report** as written, with `$ARGUMENTS` as the direction the user named (empty means none); a file it names as beside it is in `~/.claude/skills/improve-codebase-architecture/`. Do not ask which candidate to explore and do not run its **3. Grilling loop** for the list: this file replaces both. Read `docs/agents/workflow.md`, `docs/agents/project.md` and `~/.claude/kit/skills/triage.md` first. Set the Session title's Phase to `audit`.

## 1. Previous report and Claim

- **Previous report**: `git log main -1 --grep='^\[arch-audit\] report:' --format=%H`; `git show --name-only <sha>` lists its `report.md`, `git show <sha>:<path>` reads it. Hand the sub-agent that walks the codebase each candidate the report's 處置 dropped, with its reason, and each it sent to an Issue still open (`triage.md` **Previous report**): it leaves out a dropped one whose reason still holds, and every one whose Issue is open. None: say so.
- **Claim**: create `.scratch/arch-audit-<YYYY-MM-DD>/` in `main`'s checkout (`git worktree list`, its first line) before exploring. Until its `report.md` is committed it is the Claim, and `/next` lists it as probing. Already there with no committed `report.md`: another session is running one; stop and tell the owner. With a committed one: append `-2` (`-3`, ...).

Done when: the previous report (or none) and the directory are written in chat.

## 2. Explore and HTML report

As the upstream skill says, except that the HTML's text is in Traditional Chinese; the `/codebase-design` vocabulary, `CONTEXT.md` terms, file paths and the strength badges (`Strong`, `Worth exploring`, `Speculative`) stay in English. The HTML stays in the temp directory.

Done when: the HTML is open and its absolute path is in chat.

## 3. Disposition

Every candidate goes through the Disposition of `~/.claude/kit/skills/triage.md` (**The tree**, **Issues of branches 1 and 3**, **Default**, **Lowest tier**, **處置**); it is not restated here. The previous report's Drops and open Issues are already read in section 1: leave them out as `triage.md` **Previous report** says, even if the exploration raised them again.

- **Every candidate holds a Design decision**: the interface of the deepened module is decided with the owner, and where a seam goes changes the cost of every later change. So only branch 1 (a candidate in another repo: an Issue there) or Triage applies, never Self-applied.
- **Verdicts** Triage offers: Grill, Issue, Drop; no Apply, since a deepening is never settled by one answer. Recommended Issue, Grill second (the **Default**).
- **Lowest tier**: `Speculative`.
- **Grill**: run the upstream skill's **3. Grilling loop** for that candidate (`domain-modeling` keeping `CONTEXT.md` current; a rejection with a load-bearing reason offered as an ADR), ending in a spec as `workflow.md` says. Several Grill picks run one after another, once every Triage question is answered; the report waits for them.
- **Drop**: when the owner's reason is load-bearing, a future explorer would need it to avoid re-suggesting the candidate, offer an ADR as the upstream skill does, committed with the report; the reason goes into 處置 either way.

Done when: every candidate has an outcome, and every Issue is filed or drafted as `triage.md` says.

## 4. Report and commit

Write `report.md` in the directory, its body in Traditional Chinese:

- **範圍**: the repo and commit, the direction explored (the owner's, or the hot spots inferred), the HTML's absolute path, and the previous report (or none).
- **候選**: one entry per candidate: files, problem, solution, recommendation strength.
- **處置**: as `triage.md` **處置** says, one line per candidate; `無建議` when there are none.

Commit `report.md`, with any ADR a Drop wrote, onto `main` as `workflow.md` **Commits** says for work that is not a branch's own: `[arch-audit] report: <date>, <n> candidates`. That subject is the only one carrying `report:`: the next run finds the previous report by it. The Claim ends with this commit. Push as `global.md` says.

Done when: the report commit is on `main` and the final message gives its path and each candidate's outcome.
