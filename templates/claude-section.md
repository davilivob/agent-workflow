## Workflow

Before any work, read `docs/agents/workflow.md` and `docs/agents/project.md`. `workflow.md` is identical in every project and synced with `/sync-workflow`; everything particular to this repo is in `project.md`.

## Agent skills

### Issue tracker

Specs are markdown files in `.scratch/<feature-slug>/`, one directory per feature; Issues are GitHub or Gitea issues (`workflow.md` **Issues**). See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `CONTEXT.md` at the root plus `docs/adr/`. See `docs/agents/domain.md`.
