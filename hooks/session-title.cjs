// Session title: the Device code, Repo and Session title lines that head the SessionStart context, and the reminder said at every prompt.
// Loading it runs nothing.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { sessionDir } = require('./drift-check.cjs');

const DEVICE = path.join(os.homedir(), '.claude', 'device');

function device() {
  let code = '';
  try { code = fs.readFileSync(DEVICE, 'utf8').trim(); } catch {}
  return code ? `Device: ${code}` : `Device: ? (no Device code in ${DEVICE})`;
}

// The repo's short name: the folder holding git's common dir, so a worktree gives its main repo's name; outside git, the folder's own name.
function repo(dir) {
  try {
    const common = execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 }).trim();
    return `Repo: ${path.basename(path.dirname(path.resolve(dir, common)))}`;
  } catch { return `Repo: ${path.basename(path.resolve(dir))}`; }
}

// Said here, at session start, because the rule in global.md alone gets skipped: the tool is deferred.
const LOAD = 'The tool is deferred; load it first with ToolSearch "select:mcp__ccd_session_mgmt__set_session_title". Without that tool, skip it.';
const TITLE = `Session title: set it now with set_session_title (session self): [<Device code>] <repo> · <Phase> · <topic>, as global.md says. ${LOAD}`;
// After /clear the work is not known yet, so the title says so until it is.
// Not set by this hook through hookSpecificOutput.sessionTitle: the desktop app ignored it (tested 2026-10-24).
const CLEARED = `Session title: the session was just cleared; set it now with set_session_title (session self) to [<Device code>] <repo> · Cleared, then to [<Device code>] <repo> · <Phase> · <topic> once the work is known, as global.md says. ${LOAD}`;
// Said at every prompt, because nothing else fires when the topic changes mid-session.
// The language line too: said only at session start, it slipped after long English tool output (#6).
const PROMPT = `Session title: if this message changes the repo, Phase or topic, first update it with set_session_title (session self), as global.md says. ${LOAD}
Language: reply in Traditional Chinese (繁體中文), as global.md says, even right after long English tool output; check your reply's first sentence before sending.`;

// The SessionStart context's first lines: after /clear (source 'clear') the work is not known yet.
const head = (input) => `${device()}\n${repo(sessionDir(input))}\n${input.source === 'clear' ? CLEARED : TITLE}`;

module.exports = { head, PROMPT };
