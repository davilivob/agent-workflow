// Audit due module: the Rule audit and Outcome audit reminders in the Drift report. Needs node and git.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { sandbox, expect } = require('./helpers.cjs');
const box = sandbox('audit-due'); const { HOME, env, sh, clone, session } = box;

// The kit, reached through ~/.claude/kit: audit lines read its templates/.
const kit = clone('kit-real'); fs.mkdirSync(path.join(kit, 'templates')); fs.symlinkSync(kit, path.join(HOME, '.claude', 'kit'), 'junction');

// The Rule audit reminder: files written, committed as `msg` dated `daysAgo` back, and pushed, so the repo has no Drift.
function rules(dir, files, msg = 'rules', daysAgo = 0) {
  for (const [f, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), text);
  }
  const date = new Date(Date.now() - daysAgo * 86400000).toISOString();
  sh(dir, 'add', '-A');
  execFileSync('git', ['commit', '-q', '--allow-empty', '-m', msg], { cwd: dir, env: { ...env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date }, stdio: 'ignore' });
  sh(dir, 'push', '-q');
}
const never = clone('audit-never');
rules(never, { 'CLAUDE.md': 'x'.repeat(7000) });
assert.strictEqual(session(never), null, 'never audited, rule layer under 8k: silent');
rules(never, { 'sub/CLAUDE.md': 'x'.repeat(2000) });
expect(session(never), [`Drift check for ${never}`, 'rule audit: due (never run, rule layer 9000 characters); suggest /rule-audit; run it only when the owner says so'], false, 'never audited, over 8k with a nested CLAUDE.md');
assert.ok(box.lastOwner.includes('該做 Rule audit 了（從沒跑過，規則層 9000 字元）'), box.lastOwner);
const carried = clone('audit-carried');
rules(carried, { 'CLAUDE.md': 'x'.repeat(100), 'docs/agents/workflow.md': 'x'.repeat(20000), 'docs/agents/project.md': 'x'.repeat(100) });
assert.strictEqual(session(carried), null, "the kit's workflow.md is not in the rule layer");
fs.writeFileSync(path.join(kit, 'templates', 'dev-server.md'), '\n## Dev server\n\n- x\n');
sh(kit, 'add', 'templates'); sh(kit, 'commit', '-q', '-m', 'dev-server'); sh(kit, 'push', '-q');
const devServer = clone('audit-dev-server');
rules(devServer, { 'docs/agents/project.md': `# Project\n\n## Sync\n\nPush: ask\n\n## Dev server\n\n${'x'.repeat(9000)}\n` });
assert.strictEqual(session(devServer), null, "the kit's Dev server section in project.md is not in the rule layer");
const recent = clone('audit-recent');
rules(recent, { 'CLAUDE.md': 'x'.repeat(9000) }, 'rules', 50);
rules(recent, {}, '[rule-audit] keep: everything', 5);
assert.strictEqual(session(recent), null, 'audited 5 days ago, no growth: silent');
const late = clone('audit-stale');
rules(late, { 'CLAUDE.md': 'x'.repeat(100) }, '[rule-audit] trim: x', 40);
expect(session(late), ['rule audit: due (last one 40 days ago)'], false, 'audited 40 days ago');
assert.ok(box.lastOwner.includes('距上次 40 天'), box.lastOwner);
const grown = clone('audit-grown');
rules(grown, { 'CLAUDE.md': 'x'.repeat(4000) }, '[rule-audit] trim: x', 1);
rules(grown, { 'CONTEXT.md': 'x'.repeat(2000) });
expect(session(grown), ['rule audit: due (rule layer grew 50% since the last one)'], false, 'grown 50% since the audit');
assert.ok(box.lastOwner.includes('規則層比上次多了 50%'), box.lastOwner);
const specOnly = clone('audit-spec-only');
rules(specOnly, { 'CLAUDE.md': 'x'.repeat(9000) }, '[rule-audit] spec: the skill', 2);
rules(specOnly, { 'a.txt': 'a' }, '[rule-audit] review fixes: trim: wording', 1);
rules(specOnly, { 'b.txt': 'b' }, '[specs-review] rule-audit: [rule-audit] keep: quoted mid-subject', 0);
expect(session(specOnly), ['rule audit: due (never run, rule layer 9000 characters)'], false, "only the skill's own `[rule-audit]` commits: still never run");
const reportOnly = clone('audit-report-only');
rules(reportOnly, { 'CLAUDE.md': 'x'.repeat(9000) }, '[rule-audit] report: 2026-12-01, 3 findings, rule layer 9000', 5);
assert.strictEqual(session(reportOnly), null, 'a `[rule-audit] report:` commit alone dates the audit');
const reportLate = clone('audit-report-late');
rules(reportLate, { 'CLAUDE.md': 'x'.repeat(100) }, '[rule-audit] report: old', 40);
expect(session(reportLate), ['rule audit: due (last one 40 days ago)'], false, 'dated by `report:`, 40 days ago');

// The Outcome audit reminder: `n` specs under `.scratch/<prefix><i>/`, set `Status: done` in one commit.
const specs = (dir, prefix, n, msg, daysAgo) => rules(dir, Object.fromEntries(Array.from({ length: n },
  (_, i) => [`.scratch/${prefix}${i}/spec.md`, `Status: done\r\nMerge: auto\n\n# ${prefix}${i}\n`])), msg, daysAgo);
const outcome = (text) => text?.split('\n').find((l) => l.includes('outcome audit')) ?? null;
const oStale = clone('outcome-stale');
specs(oStale, 'old', 2, 'done', 50);
rules(oStale, { 'x.txt': 'x' }, '[outcome-audit] report: 2026-01-01', 40);
assert.strictEqual(outcome(session(oStale)), '- outcome audit: due (last one 40 days ago); suggest /outcome-audit; run it only when the owner says so', 'last report 40 days ago');
assert.ok(box.lastOwner.includes('該做 Outcome audit 了（距上次 40 天），建議跑 /outcome-audit'), box.lastOwner);
const oMany = clone('outcome-many');
specs(oMany, 'before', 3, 'done', 20);
rules(oMany, { 'y.txt': 'y' }, '[outcome-audit] report: 2026-01-01', 5);
specs(oMany, 'after', 10, 'done', 1);
assert.strictEqual(outcome(session(oMany)), '- outcome audit: due (10 specs done since the last one); suggest /outcome-audit; run it only when the owner says so', '10 specs done since the last report, the 3 before it not counted');
assert.ok(box.lastOwner.includes('上次之後又有 10 份 spec done'), box.lastOwner);
const oNever = clone('outcome-never');
specs(oNever, 's', 9, 'done', 3);
rules(oNever, { '.scratch/open/spec.md': 'Status: ready-for-agent\n\n## Notes\n\nStatus: done\n' }); // `done` below the header does not count
rules(oNever, { '.scratch/body-only/spec.md': 'Merge: auto\n\n## Notes\n\nStatus: done\n' }); // nor below a header without `Status:`
assert.strictEqual(outcome(session(oNever)), null, 'never run, 9 specs done: silent');
rules(oNever, { '.scratch/title-first/spec.md': '# title-first\r\n\r\nStatus: done\r\n\r\n## Notes\r\n' }); // a title before the header's lines
assert.strictEqual(outcome(session(oNever)), '- outcome audit: due (never run, 10 specs done); suggest /outcome-audit; run it only when the owner says so', 'never run, 10 specs done');
assert.ok(box.lastOwner.includes('從沒跑過，已有 10 份 spec done'), box.lastOwner);
const oSpecOnly = clone('outcome-spec-only');
specs(oSpecOnly, 's', 10, 'done', 3);
rules(oSpecOnly, { '.scratch/outcome-audit/spec.md': 'Status: ready-for-agent\n' }, '[outcome-audit] spec: the skill', 1);
rules(oSpecOnly, { 'z.txt': 'z' }, '[outcome-audit] Review fixes: report: wording', 0);
rules(oSpecOnly, { 'v.txt': 'v' }, '[specs-review] outcome-audit: the Drift reminder reads only `[outcome-audit] report:` commits', 0);
assert.strictEqual(outcome(session(oSpecOnly)), '- outcome audit: due (never run, 10 specs done); suggest /outcome-audit; run it only when the owner says so', 'only the skill\'s own `[outcome-audit]` commits: still never run');
const oNotDue = clone('outcome-not-due');
specs(oNotDue, 'before', 12, 'done', 20);
rules(oNotDue, { 'w.txt': 'w' }, '[outcome-audit] report: 2026-01-01', 5);
specs(oNotDue, 'after', 9, 'done', 1);
assert.strictEqual(session(oNotDue), null, 'report 5 days ago, 9 specs done since: silent');
console.log('PASS');
