// Audit due: whether a Rule audit or an Outcome audit is due. At session start a reminder, silent when it cannot tell (not Drift: never Unknown); in the Overview, Unknown then.
// Loading it runs nothing; hooks/drift-check.cjs's session() calls notes(), hooks/overview.cjs calls due().
const fs = require('fs');
const path = require('path');
const { git, ENV } = require('./drift-check.cjs');
const specHeader = require('../lib/spec.cjs');
const { blobs } = require('../lib/blobs.cjs');

// The rule layer, as skills/rule-audit/SKILL.md defines it: change both together. Paths are git's, with `/`.
const KIT_CARRIED = ['workflow.md', 'issue-tracker.md', 'domain.md'].map((f) => `docs/agents/${f}`);
function inRuleLayer(p, self) {
  if (/(^|\/)(node_modules|\.git)\//.test(p) || /(^|\/)\.claude\/worktrees\//.test(p)) return false;
  if (/(^|\/)(CLAUDE|AGENTS|CONTEXT)\.md$/.test(p)) return true;
  if (p.startsWith('docs/agents/')) return !KIT_CARRIED.includes(p);
  if (p === 'docs/silent-failures.md' || p.startsWith('docs/adr/') || /^\.claude\/skills\/[^/]+\/SKILL\.md$/.test(p)) return true;
  return self && (p === 'global.md' || p.startsWith('templates/') || p.startsWith('skills/'));
}
// A Rule audit is due: 30 days since the last `[rule-audit] keep:`, `trim:`, `delete:` or `report:` commit, 25% growth since it, or never and over 8k characters.
// Only those four verbs count: the spec that built the skill carries the `[rule-audit]` prefix too. skills/rule-audit/SKILL.md names them: change both together.
async function auditNote(top, kit, self) {
  // The `## ` sections /sync-workflow writes into the root CLAUDE.md from the kit's claude-section.md, and appends to project.md
  // from its dev-server.md, are not this repo's rules.
  // shortcut: matched by heading, so a repo's own `## Workflow` (or `## Dev server` in project.md) drops out too; mark the synced block if that ever hides a due audit.
  const heads = (f) => { try { return fs.readFileSync(path.join(kit, 'templates', f), 'utf8').split(/\r?\n/).filter((l) => l.startsWith('## ')).map((l) => l.trim()); } catch { return []; } };
  const synced = self ? {} : { 'CLAUDE.md': heads('claude-section.md'), 'docs/agents/project.md': heads('dev-server.md') };
  const own = (p, text) => {
    const drop = synced[p];
    if (!drop) return text;
    let skip = false;
    return text.split(/\r?\n/).filter((l) => { if (/^##? /.test(l)) skip = drop.includes(l.trim()); return !skip; }).join('\n');
  };
  const sum = (paths, texts) => paths.reduce((n, p, i) => n + own(p, texts[i]).length, 0);
  const list = (o) => o.split('\0').filter((p) => p && inRuleLayer(p, self));
  // shortcut: untracked rule files count now but not in the last audit's commit; drop --others if drafts trip the 25%.
  const now = list(await git(top, ['ls-files', '-z', '--cached', '--others', '--exclude-standard']));
  const size = sum(now, now.map((p) => { try { return fs.readFileSync(path.join(top, p), 'utf8'); } catch { return ''; } }));
  const last = (await git(top, ['log', '-1', '-E', '--grep=^\\[rule-audit\\] (keep|trim|delete|report):', '--format=%H %ct'])).trim();
  const why = [];
  if (!last) { if (size > 8000) why.push(`never run, rule layer ${size} characters`); }
  else {
    const [sha, at] = last.split(' ');
    const days = Math.floor((Date.now() / 1000 - Number(at)) / 86400);
    const then = list(await git(top, ['ls-tree', '-r', '-z', '--name-only', sha]));
    const before = sum(then, await blobs(top, then.map((p) => `${sha}:${p}`), ENV));
    if (days > 30) why.push(`last one ${days} days ago`);
    if (before && size > before * 1.25) why.push(`rule layer grew ${Math.round((size / before - 1) * 100)}% since the last one`);
  }
  return why.length ? `rule audit: due (${why.join(', ')}); suggest /rule-audit; run it only when the owner says so` : null;
}

// An Outcome audit is due: 30 days since the last `[outcome-audit] report:` commit on main, or 10 specs set `Status: done` on main
// since it (since ever, with none). Only `report:` counts: the spec that built the skill carries the `[outcome-audit]` prefix too.
// At a line's start: a commit about the skill may quote the prefix mid-subject. skills/outcome-audit/SKILL.md dates it the same way: change both together.
async function outcomeNote(top) {
  const last = (await git(top, ['log', '-1', '--grep=^\\[outcome-audit\\] report:', '--format=%H %ct', 'main'])).trim();
  const done = async (rev) => {
    const specs = (await git(top, ['ls-tree', '-r', '-z', '--name-only', rev, '--', '.scratch'])).split('\0')
      .filter((p) => /^\.scratch\/[^/]+\/spec\.md$/.test(p));
    const texts = specs.length ? await blobs(top, specs.map((p) => `${rev}:${p}`), ENV) : [];
    return new Set(specs.filter((p, i) => specHeader.field(texts[i], 'Status') === 'done'));
  };
  const now = await done('main');
  const why = [];
  if (!last) { if (now.size >= 10) why.push(`never run, ${now.size} specs done`); }
  else {
    const [sha, at] = last.split(' ');
    const days = Math.floor((Date.now() / 1000 - Number(at)) / 86400);
    const then = await done(sha);
    const since = [...now].filter((p) => !then.has(p)).length;
    if (days > 30) why.push(`last one ${days} days ago`);
    if (since >= 10) why.push(`${since} specs done since the last one`);
  }
  return why.length ? `outcome audit: due (${why.join(', ')}); suggest /outcome-audit; run it only when the owner says so` : null;
}

// The owner's copy of these reminders, in Traditional Chinese; hooks/drift-check.cjs's zh() applies them after its own pairs.
const ZH = [
  [/^- rule audit: due \((.*)\); suggest \/rule-audit; run it only when the owner says so$/, '- 該做 Rule audit 了（$1），建議跑 /rule-audit'],
  [/never run, rule layer (\d+) characters/, '從沒跑過，規則層 $1 字元'],
  [/last one (\d+) days ago/, '距上次 $1 天'],
  [/rule layer grew (\d+)% since the last one/, '規則層比上次多了 $1%'],
  [/^- outcome audit: due \((.*)\); suggest \/outcome-audit; run it only when the owner says so$/, '- 該做 Outcome audit 了（$1），建議跑 /outcome-audit'],
  [/never run, (\d+) specs done/, '從沒跑過，已有 $1 份 spec done'],
  [/(\d+) specs done since the last one/, '上次之後又有 $1 份 spec done'],
];

const TIMEOUT = 10000; // each audit's, under the session's deadline

// Both audits, Rule audit first: { name, line, unknown }. line: its reminder, null when not due; unknown: why it could not be told, else null.
function due(top, kit, self) {
  const told = (name, p) => Promise.race([
    p.then((line) => ({ name, line, unknown: null }), (e) => ({ name, line: null, unknown: e.message })),
    new Promise((r) => setTimeout(r, TIMEOUT, { name, line: null, unknown: `timed out after ${TIMEOUT / 1000}s` }).unref()),
  ]);
  return Promise.all([told('rule', auditNote(top, kit, self)), told('outcome', outcomeNote(top))]);
}

// The reminders due; one that cannot be told says nothing.
const notes = async (top, kit, self) => (await due(top, kit, self)).map((a) => a.line).filter(Boolean);

module.exports = { due, notes, ZH };
