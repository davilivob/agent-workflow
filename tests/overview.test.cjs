// Overview: the overview command's report, and the summary a Lead session opens with. Runs both as processes in throwaway repos, with a fake `gh` first on PATH. Needs node and git.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { sandbox, fakeClis } = require('./helpers.cjs');

// shortcut: the fake gh is a script with a #! line, as in channel.test.cjs; add an .exe fake when a Windows device must run this.
if (process.platform === 'win32') { console.log('overview.test.cjs: skipped on Windows'); process.exit(0); }

const OVERVIEW = path.join(__dirname, '..', 'bin', 'overview.cjs');
const box = sandbox('overview'); const { T, HOME, env, sh, clone, session } = box;
const BIN = path.join(T, 'fakebin');
fs.mkdirSync(BIN);
fakeClis(BIN, ['gh']);
env.PATH = `${BIN}${path.delimiter}${env.PATH}`;
const ISSUE = (n) => ({ number: n, createdAt: '2026-12-01T00:00:00Z', title: 't', body: '' });
const gh = (...rules) => fs.writeFileSync(path.join(BIN, 'fake.json'), JSON.stringify({ gh: [...rules, { match: '^issue list ', out: '[]' }] }));
gh();

const dot = (f) => path.join(HOME, '.claude', f);
const roots = (...lines) => fs.writeFileSync(dot('drift-roots'), lines.join('\n'));
const out = (dir, ...args) => execFileSync('git', args, { cwd: dir, env, encoding: 'utf8' }).trim();
// Writes the files, commits them dated `daysAgo` back, and pushes.
function put(dir, files, msg = 'x', daysAgo = 0) {
  for (const [f, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), text); }
  const date = new Date(Date.now() - daysAgo * 86400000).toISOString();
  sh(dir, 'add', '-A');
  execFileSync('git', ['commit', '-q', '--allow-empty', '-m', msg], { cwd: dir, env: { ...env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date }, stdio: 'ignore' });
  sh(dir, 'push', '-q');
}
// A clone whose origin reads as github.com/me/<name>, so its Channel is the fake gh; git itself still reaches the bare remote.
function repo(name, parent) {
  const dir = clone(name, parent);
  const url = out(dir, 'remote', 'get-url', 'origin');
  sh(dir, 'remote', 'set-url', 'origin', `git@github.com:me/${name}.git`);
  sh(dir, 'config', `url.${url}.insteadOf`, `git@github.com:me/${name}.git`);
  return dir;
}
function cli(cwd = T, ...args) {
  const r = spawnSync(process.execPath, [OVERVIEW, ...args], { cwd, env, encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
}
function ok(cwd) { const r = cli(cwd); assert.strictEqual(r.code, 0, r.err); return r.out; }

// `git remote get-url` answers with insteadOf applied, so the fake origin would read as the bare path: channel must see github.com.
// A wrapper first on PATH answers that one call from the config, and hands every other to the real git.
const realGit = execFileSync('which', ['git'], { encoding: 'utf8' }).trim();
fs.writeFileSync(path.join(BIN, 'git'), `#!/bin/sh\necho "$PWD $*" >> "${T}/git-calls"\n[ "$*" = "remote get-url origin" ] && exec "${realGit}" config remote.origin.url\nexec "${realGit}" "$@"\n`, { mode: 0o755 });

// The whole Overview Unknown, and a usage error.
let r = cli();
assert.deepStrictEqual([r.code, r.out], [1, '']);
assert.match(r.err, /^Unknown: 沒有 ~\/\.claude\/drift-roots/);
fs.mkdirSync(path.join(T, 'empty')); roots(path.join(T, 'empty'));
r = cli();
assert.deepStrictEqual([r.code, r.out], [1, '']);
assert.match(r.err, /^Unknown: .*找不到 repo/);
r = cli(T, '--json');
assert.deepStrictEqual([r.code, r.out, r.err], [2, '', 'usage: overview\n']);

// The kit, with two versions of its template.
const ROOT = path.join(T, 'root');
const kit = repo('kit', ROOT);
put(kit, { 'templates/workflow.md': 'v1\n' });
const v1 = out(kit, 'rev-parse', 'HEAD');
put(kit, { 'templates/workflow.md': 'v2\n' });
const v2 = out(kit, 'rev-parse', 'HEAD');
fs.symlinkSync(kit, dot('kit'), 'junction');
const on = (sha) => ({ 'docs/agents/workflow.md': `Template: ${sha}\nbody\n` });
const make = (name, files = {}, parent = ROOT) => { const d = repo(name, parent); put(d, files); return d; };
const spec = (slug, header) => ({ [`.scratch/${slug}/spec.md`]: `${header}\n\n# ${slug}\n\n## Problem Statement\n` });

// Upkeep: an old, a missing and an unreadable workflow.md; a repo with nothing due is not named.
make('a-absent'); make('a-current', on(v2)); make('b-old', on(v1)); make('b-unmarked', { 'docs/agents/workflow.md': '# Workflow\n' }); make('b-foreign', on('f'.repeat(40)));
roots(ROOT);
let t = ok();
assert.strictEqual(t, ['工作：沒有待做的', '', '**維護**', '- workflow.md 過舊：b-old', '- 未採用：a-absent', '', '**無法確認**',
  '- b-foreign 的 sync：workflow.md 的 Template fffffff 不在本機 kit 裡，kit 可能落後', '- b-unmarked 的 sync：workflow.md 沒有 `Template:` 行', ''].join('\n'),
'a repo with nothing due is not named; the kit is the template: never absent; no retired line with none retired');

// Audits, work and Issues. Each repo in a root of its own.
const WORK = path.join(T, 'work');
const big = { 'CLAUDE.md': 'x'.repeat(9000) };
const tenDone = Object.assign({}, ...Array.from({ length: 10 }, (_, i) => spec(`d${i}`, 'Status: done')));
make('rule', big, WORK); make('outcome', tenDone, WORK); make('both', { ...big, ...tenDone }, WORK);
const READY = 'Status: ready-for-agent\nPlan: no';
const every = make('every', {
  ...spec('claimed', READY), ...spec('needs-plan', 'Status: ready-for-agent'), ...spec('ready', READY), ...spec('ready2', READY), ...spec('blocked', `${READY}\nAfter: ready`), ...spec('odd', 'Status: hm'),
  '.scratch/awaits/spec.md': `${READY}\n\n# a\n\n## Comments\n\n- Awaiting OS-bound verification (plan9): \`x\`\n`,
  ...spec('finished', 'Status: done'),
  '.scratch/ux-probe-a/report.md': '# r\n\n## 建議\n\n1. one\n\n## 處置\n\n待處置\n',
}, WORK);
// Claims dated by their branch's last commit, local time; `ready2` is being planned, its Claim the newest.
const branch = (dir, name, day) => {
  const commit = execFileSync('git', ['commit-tree', 'HEAD^{tree}', '-m', 'x'], { cwd: dir, env: { ...env, GIT_AUTHOR_DATE: `${day}T12:00:00`, GIT_COMMITTER_DATE: `${day}T12:00:00` }, encoding: 'utf8' }).trim();
  sh(dir, 'branch', name, commit);
};
fs.writeFileSync(path.join(every, '.scratch/ready2/plan.md'), 'Writing\n');
branch(every, 'claimed', '2026-03-01'); branch(every, 'finished', '2026-01-01');
fs.mkdirSync(path.join(every, '.scratch/draft')); fs.writeFileSync(path.join(every, '.scratch/draft/spec.md'), READY);
branch(make('no-gh', spec('odd', '# no header'), WORK), 'bare', '2026-02-01');
const master = make('master', {}, WORK); sh(master, 'branch', '-m', 'main', 'master');
gh({ match: '^issue list -R me/every ', out: JSON.stringify([ISSUE(1), ISSUE(2), ISSUE(3)]) }, { match: '^issue list -R me/no-gh ', err: 'please run: gh auth login\n', code: 4 });
roots(WORK);
const before = fs.readdirSync(WORK).map((d) => [d, out(path.join(WORK, d), 'status', '--porcelain', '--ignored'), fs.existsSync(path.join(WORK, d, '.git', 'FETCH_HEAD'))]);
fs.rmSync(path.join(T, 'git-calls'), { force: true });
t = ok();
assert.ok(!/ (fetch|pull) /.test(fs.readFileSync(path.join(T, 'git-calls'), 'utf8')), 'no fetch');
assert.deepStrictEqual(fs.readdirSync(WORK).map((d) => [d, out(path.join(WORK, d), 'status', '--porcelain', '--ignored'), fs.existsSync(path.join(WORK, d, '.git', 'FETCH_HEAD'))]), before, 'nothing written to any repo');
// The groups: every item, the last moved first across repos, then those with no time in scan order; then upkeep, Issues and what cannot be told.
const today = new Date().toLocaleDateString('sv');
assert.strictEqual(t.split('\n\n**無法確認**\n')[0], [
  '**進行中**', `- every \`ready2\` — ready2（寫 plan 中） · ${today}`, '- every `claimed` — claimed · 2026-03-01', '- no-gh `bare` — 沒有 spec · 2026-02-01', '- every `finished` — finished（Status: done） · 2026-01-01', '',
  '**待寫 plan**', '- every `needs-plan` — needs-plan', '',
  '**可開工**', '- every `ready` — ready', '',
  '**卡住**', '- every `blocked` — blocked', '',
  '**等指定作業系統驗證**', '- every `awaits` — a', '',
  '**狀態不明**', '- every `odd` — odd（Status: hm）', '- no-gh `odd` — no header（沒有 Status）', '',
  '**待處置**', `- every \`ux-probe-a\` — 1 項建議 · ${today}`, '',
  '**寫作中 spec**', '- every `draft`', '',
  '**維護**', '- rule audit 到期：both、rule', '- outcome audit 到期：both、outcome', '- 未採用：both、every、master、no-gh、outcome、rule', '',
  '**Issue**：every 3'].join('\n'), t);
assert.match(t, /\n\*\*無法確認\*\*\n- master 的 outcome audit：.+\n- master 的 工作與 Issue：this repo has no local branch `main`\n- no-gh 的 Issue：gh issue list failed \(exit 4\)：please run: gh auth login\n$/, 'only the Channel failed for no-gh; no main: the Outcome audit, specs and Issues cannot be told');
assert.strictEqual(ok(every), t, 'the same from any directory');

// Retired repos only counted; a missing root named; two repos of one name told apart.
make('rule', {}, path.join(T, 'twin'));
roots(WORK, `!${path.join(WORK, 'both')}`, `!${every}`, path.join(T, 'gone'), path.join(T, 'twin'));
t = ok();
assert.ok(!/[：、]both[、\n]/.test(t), t);
assert.ok(t.trimEnd().endsWith('\n\n2 個 retired 沒有檢查'), t);
assert.ok(!/^- every /m.test(t), 'no item of a retired repo');
assert.ok(t.includes(`- ${path.join(T, 'gone')}：目錄不存在\n`), t);
assert.ok(t.includes(`\n- rule audit 到期：${path.join(WORK, 'rule')}\n`) && t.includes(`、${path.join(T, 'twin', 'rule')}`), t);

// A Lead session's summary: the kit's, the Knowledge base's and their worktrees', the same in each.
const AGENT = /^This is a Lead session: set the Session title's Phase to `lead`\..*`overview` skill; start nothing before the owner picks\.$/;
function lead(dir) { // the summary, checked to be the owner's and the agent's alike; null in any other session
  const lines = (session(dir) ?? '').split('\n');
  if (!AGENT.test(lines.at(-1))) { assert.ok(!/維護：|工作：|Overview：/.test(box.lastOwner ?? ''), box.lastOwner); return null; }
  const at = lines.findIndex((l) => /^(維護|Overview)：/.test(l));
  const text = lines.slice(at, -1).join('\n');
  assert.ok(box.lastOwner === text || box.lastOwner.endsWith(`\n${text}`), box.lastOwner);
  return text;
}
const kb = make('kb', {}, T);
fs.writeFileSync(dot('knowledge_base.conf'), `repo=${kb}\n`); // no inbox=: the Guard knows no Knowledge base, a Lead session does
const wt = (dir) => { const w = path.join(dir, '.claude', 'worktrees', 'w'); sh(dir, 'worktree', 'add', '-q', '--detach', w); return w; };
roots(WORK, ROOT);
const SUMMARY = '維護：4 項 audit 到期（3 個 repo）、1 個 repo 的 workflow.md 過舊、3 個 repo 無法確認\n'
  + '工作：4 項進行中、1 項待寫 plan、1 項可開工、1 項卡住、1 項等指定作業系統驗證、2 項狀態不明、1 項待處置、1 項寫作中 spec、3 個 Issue、2 個 repo 無法確認';
for (const d of [kit, kb, wt(kb), wt(kit)]) assert.strictEqual(lead(d), SUMMARY, d);
assert.strictEqual(lead(every), null, 'any other repo: no summary');
roots(path.join(T, 'twin'), path.join(T, 'gone'));
assert.strictEqual(lead(kb), '維護：沒有到期的、1 個目錄無法確認\n工作：沒有待做的、1 個目錄無法確認');
roots(path.join(T, 'twin'));
assert.strictEqual(lead(kb), '維護：沒有到期的\n工作：沒有待做的');
assert.strictEqual(box.lastOwner.startsWith('維護：'), false, 'the worktree directory left untracked above is Drift, before the summary');

// It fails whole: one line, the Drift report before it intact.
fs.rmSync(dot('drift-roots'));
assert.match(lead(kb), /^Overview：無法確認，沒有 ~\/\.claude\/drift-roots[^\n]*$/);
assert.ok(box.lastOwner.startsWith(`Drift 檢查：${kb}\n- 有未 commit 的變更\n`), box.lastOwner);

// One repo still not read at the deadline is Unknown; the others and the Drift report are there.
fs.writeFileSync(path.join(BIN, 'gh'), `#!/bin/sh\ncase "$*" in *me/every*) echo $$ >> '${path.join(T, 'hung')}'; exec sleep 60;; esac\necho '[]'\n`, { mode: 0o755 });
roots(WORK);
const start = Date.now();
assert.strictEqual(lead(kb), '維護：4 項 audit 到期（3 個 repo）、2 個 repo 無法確認\n工作：1 項進行中、1 項狀態不明、2 個 repo 無法確認');
assert.ok(Date.now() - start < 20000, 'stopped at its deadline');
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const hung = fs.readFileSync(path.join(T, 'hung'), 'utf8').trim().split('\n').map(Number);
assert.ok(hung.some(alive), 'the hung gh outlives the hook');
while (hung.some(alive) && Date.now() - start < 30000) execFileSync('sleep', ['0.5']);
assert.ok(!hung.some(alive), 'and channel ends it');
assert.ok(box.lastOwner.startsWith(`Drift 檢查：${kb}\n- 有未 commit 的變更\n`), box.lastOwner);

// Without knowledge_base.conf the kit alone is a Lead repo.
roots(path.join(T, 'twin'));
fs.rmSync(dot('knowledge_base.conf'));
assert.strictEqual(lead(kb), null);
assert.strictEqual(lead(kit), '維護：沒有到期的\n工作：沒有待做的');
console.log('PASS');
