// The one place in the kit that reads ~/.claude/knowledge_base.conf (CONTEXT.md, Knowledge base); the Guard and hooks/overview.cjs require it. Never throws.
const fs = require('fs');
const os = require('os');
const path = require('path');

// { repo, inbox } as written there, inbox null when its key is missing; null with no file, no repo=, or a repo= that is no directory.
function knowledgeBase() {
  try {
    const conf = Object.fromEntries(fs.readFileSync(path.join(os.homedir(), '.claude', 'knowledge_base.conf'), 'utf8')
      .split(/\r?\n/).map((l) => /^([^=]+)=(.*)$/.exec(l)).filter(Boolean).map((m) => [m[1].trim(), m[2].trim()]));
    if (!conf.repo || !fs.statSync(conf.repo).isDirectory()) return null;
    return { repo: conf.repo, inbox: conf.inbox || null };
  } catch { return null; }
}

module.exports = { knowledgeBase };
