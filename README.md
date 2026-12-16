# kit

The owner's agent workflow, shared by every project and device:

- `templates/` — the workflow docs `/sync-workflow` writes into a repo. `templates/workflow.md` is the single source; each repo carries it verbatim under a `Template: <sha>` line.
- `skills/` — skills linked into `~/.claude/skills/` by `setup.sh`. A few are only aliases, short names to type, which read the full skill's `SKILL.md`: `/nxt` → `/next`, `/ts` → `/to-spec`, `/gwd` → `/grill-with-docs`, `/dr` → `/drain`, `/sr` → `/specs-review`, `/sw` → `/sync-workflow`, `/cr` → `/code-review`. The docs always use the full names.
- `hooks/hook-list.json` — every hook `setup.sh` installs in `~/.claude/settings.json`, one entry each: its event, matcher, command and timeout, and the name `setup.sh` reports. The only place the hooks are listed.
- `hooks/guard.cjs` — the Guard: it backs the push, commit and brainstorming rules, keeps sessions outside the kit from editing it, and keeps sessions outside the Knowledge base to its inbox.
- `hooks/drift.cjs` — the Drift hook. It only dispatches, to one module per feature beside it: `drift-check.cjs` (Drift or Unknown in the session's repo and in the kit, and whether the repo's `workflow.md` is older than the kit's template), `audit-due.cjs` (the Rule audit and Outcome audit reminders), `session-title.cjs`, `context-size.cjs` (the Compact proposal reminder) and `language-check.cjs`. Run with no arguments it is the `drift` command (`bin/`, put on PATH by hand): it fetches and reports every repo under the roots listed in `~/.claude/drift-roots`, except Retired repos: a `!<path>` line there retires that directory and every repo under it, which `drift` only counts. It also lists each repo whose `workflow.md` is older than the kit's template, counted apart from Drift, so you can see where `/sync-workflow` is due. Run `drift` before leaving a device.
- `bin/run-record` — the `run-record` command (`bin/`, on PATH with `drift`): it measures a session's time, tokens, models and efforts from its own transcript and writes a Run record (`CONTEXT.md`) under `docs/runs/`; `workflow.md`, `drain` and `specs-review` say when.
- `bin/transcripts` — the `transcripts` command (`bin/`, on PATH with `drift`): it lists this device's transcripts, the Owner messages (`CONTEXT.md`) in them and the skills called, for one repo or every project; `outcome-audit` reads transcripts through it alone.
- `bin/channel` — the `channel` command (`bin/`, on PATH with `drift`): every Issue read or written through a repo's Channel (`CONTEXT.md`), `gh` or `tea`, with one set of subcommands (`list`, `state`, `check`, `create`, `comment`, `close`) and Unknown on any failure; `workflow.md`, `send-issue` and `triage.md` call it.
- `bin/slugs` — the `slugs` command (`bin/`, on PATH with `drift`): every slug's Claim (`CONTEXT.md`) and group, what it waits for, and the open Issues, as JSON; `slugs <slug>` gives one, with whether it is on `main`. `workflow.md` **Continue** defines them; `/next`, `/drain` and `/specs-review` read them here alone.
- `lib/` — code the hooks and commands share, one topic per file: `transcript.cjs`, the only code that knows where Claude Code keeps transcripts and what a record looks like (the Drift hook, `bin/run-record` and `bin/transcripts` read them through it); `project.cjs`, the only reader of a repo's Push policy and Pull policy (the Guard and the Drift hook); `spec.cjs`, the only reader of a spec's header (the Drift hook, `bin/run-record` and `bin/slugs`); `blobs.cjs`, many files' text at a revision in one git call (the Drift hook and `bin/slugs`).
- `setup.sh` — installs all of the above on a device, and sets `language` in `~/.claude/settings.json` (unless already set) so `global.md`'s reply-language rule sits in the system prompt and does not fade over a long session.
- `global.md` — rules for every session, imported from `~/.claude/CLAUDE.md`.

## New device

```bash
git clone <kit remote url> ~/.claude/kit && sh ~/.claude/kit/setup.sh
```

On Windows, run it in Git Bash. Re-run `setup.sh` after every `git pull`; it is safe to repeat. It prints a `TODO:` line for anything it cannot install itself, such as `~/.claude/knowledge_base.conf`: `repo=` your [Knowledge base](CONTEXT.md)'s checkout on this device (an absolute path) and `inbox=` its inbox folder (relative to `repo=`); other keys in it are the Knowledge base's own, and the kit ignores them.
