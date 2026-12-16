# Issue tracker: Local Markdown

Specs for this repo live as markdown files in `.scratch/`; its Issues (`~/.claude/kit/CONTEXT.md`) are GitHub or Gitea issues, as `workflow.md` **Issues** says.

## Conventions

- One feature per directory: `.scratch/<feature-slug>/`
- The spec is `.scratch/<feature-slug>/spec.md`, headed by `Status:`, `Merge:`, `Plan:` and `Execute:` lines (see `workflow.md` for their values). `Status:` goes from `ready-for-agent` to `done`, or to `wontfix` when the owner decides against it; nothing in between
- The implementation plan is `.scratch/<feature-slug>/plan.md`
- New features are not split into tickets (see `workflow.md`). Where tickets exist, they are one file per ticket at `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`, never a single combined tickets file
- The `ready-for-agent` label `to-spec` applies is the spec's `Status: ready-for-agent` line
- Comments and conversation history append to the bottom of the file under a `## Comments` heading

## When a skill says "publish to the issue tracker"

Create a new file under `.scratch/<feature-slug>/` (creating the directory if needed).

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the ticket's number directly.
