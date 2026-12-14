# kit

The owner's agent workflow, shared by every project and device:

- `templates/` — the workflow docs `/sync-workflow` writes into a repo. `templates/workflow.md` is the single source; each repo carries it verbatim under a `Template: <sha>` line.
- `skills/` — skills linked into `~/.claude/skills/` by `setup.sh`. A few are only aliases, short names to type, which read the full skill's `SKILL.md`: `/nxt` → `/next`, `/ts` → `/to-spec`, `/gwd` → `/grill-with-docs`, `/dr` → `/drain`, `/sr` → `/specs-review`, `/sw` → `/sync-workflow`, `/cr` → `/code-review`. The docs always use the full names.
- `hooks/guard.cjs` — the Guard, a PreToolUse hook `setup.sh` installs in `~/.claude/settings.json`; it backs the push, commit and brainstorming rules, keeps sessions outside the kit from editing it, and keeps sessions outside the Knowledge base to its inbox.
- `hooks/drift.cjs` — the Drift check. As a SessionStart hook `setup.sh` installs, it fetches and reports Drift or Unknown in the session's repo and in the kit, says when the repo's `workflow.md` is older than the kit's template; as `drift.cjs --prompt`, a UserPromptSubmit hook `setup.sh` also installs, it reminds the agent at every prompt to update the Session title when the Phase or topic changes; as `drift.cjs --tool`, a PostToolUse hook on Bash, it carries the Context size reminder through a turn with no prompt, which is how a Batch run hears of it; as the `drift` command (`bin/`, put on PATH by hand), it fetches and reports every repo under the roots listed in `~/.claude/drift-roots`, except Retired repos: a `!<path>` line there retires that directory and every repo under it, which `drift` only counts. It also lists each repo whose `workflow.md` is older than the kit's template, counted apart from Drift, so you can see where `/sync-workflow` is due. Run `drift` before leaving a device.
- `bin/run-record` — the `run-record` command (`bin/`, on PATH with `drift`): it measures a session's time, tokens, models and efforts from its own transcript and writes a Run record (`CONTEXT.md`) under `docs/runs/`; `workflow.md`, `drain` and `specs-review` say when.
- `bin/transcripts` — the `transcripts` command (`bin/`, on PATH with `drift`): it lists this device's transcripts, the Owner messages (`CONTEXT.md`) in them and the skills called, for one repo or every project; `outcome-audit` reads transcripts through it alone.
- `bin/channel` — the `channel` command (`bin/`, on PATH with `drift`): every Issue read or written through a repo's Channel (`CONTEXT.md`), `gh` or `tea`, with one set of subcommands (`list`, `state`, `check`, `create`, `comment`, `close`) and Unknown on any failure; `workflow.md`, `send-issue` and `triage.md` call it.
- `lib/transcript.cjs` — the only code that knows where Claude Code keeps transcripts and what a record looks like; `hooks/drift.cjs`, `bin/run-record` and `bin/transcripts` read them through it.
- `setup.sh` — installs all of the above on a device, and sets `language` in `~/.claude/settings.json` (unless already set) so `global.md`'s reply-language rule sits in the system prompt and does not fade over a long session.
- `global.md` — rules for every session, imported from `~/.claude/CLAUDE.md`.

## New device

```bash
git clone <kit remote url> ~/.claude/kit && sh ~/.claude/kit/setup.sh
```

On Windows, run it in Git Bash. Re-run `setup.sh` after every `git pull`; it is safe to repeat. It prints a `TODO:` line for anything it cannot install itself, such as `~/.claude/knowledge_base.conf`: `repo=` your [Knowledge base](CONTEXT.md)'s checkout on this device (an absolute path) and `inbox=` its inbox folder (relative to `repo=`); other keys in it are the Knowledge base's own, and the kit ignores them.
