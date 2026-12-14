// The one place in the kit that reads a repo's docs/agents/project.md values; the Guard and hooks/drift-check.cjs require it.
// Anything unreadable or unknown is the default, and it never throws: the Guard fails closed only when it cannot load this file.
const fs = require('fs');
const path = require('path');

const ALLOWED = { push: ['ask', 'owner', 'auto'], pull: ['ff', 'rebase'] }; // the first is the default

// The repo's Push policy and Pull policy: the `Push:` and `Pull:` lines under `## Sync` in <top>/docs/agents/project.md.
function policies(top) {
  let sync = [];
  try {
    const lines = fs.readFileSync(path.join(top, 'docs', 'agents', 'project.md'), 'utf8').split(/\r?\n/);
    const start = lines.findIndex((l) => /^## Sync[ \t]*$/.test(l));
    if (start >= 0) {
      const rest = lines.slice(start + 1);
      const end = rest.findIndex((l) => l.startsWith('## '));
      sync = end < 0 ? rest : rest.slice(0, end);
    }
  } catch {}
  const read = (key, allowed) => {
    const v = sync.map((l) => new RegExp(`^${key}:[ \\t]*(\\S+)[ \\t]*$`).exec(l)?.[1]).find(Boolean);
    return allowed.includes(v) ? v : allowed[0];
  };
  return { push: read('Push', ALLOWED.push), pull: read('Pull', ALLOWED.pull) };
}

module.exports = { policies };
