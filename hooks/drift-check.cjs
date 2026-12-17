// Drift check: the session's repo and the kit (~/.claude/kit) at session start, or every repo under ~/.claude/drift-roots for the `drift` command.
// Loading it runs nothing. The only write it makes to a repo is `git fetch`. Whatever it cannot confirm is Unknown, never "no Drift".
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { policies } = require('../lib/project.cjs');

const FETCH_TIMEOUT = 15000;
const SESSION_DEADLINE = 25000; // under the 30 s timeout hooks/hook-list.json registers: a killed hook would print nothing
const ROOTS = path.join(os.homedir(), '.claude', 'drift-roots');
const KIT = path.join(os.homedir(), '.claude', 'kit');
const POINTER = 'Per global.md, act on this as its Drift rules say';
// No password, SSH or credential-manager prompt may hang the check: a fetch that needs one fails, and so is Unknown.
// ponytail: GIT_SSH_COMMAND wins over a core.sshCommand in git config; pass that one through if a device ever uses it.
const ENV = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never',
  GIT_SSH_COMMAND: process.env.GIT_SSH_COMMAND || 'ssh -o BatchMode=yes' };

function git(cwd, args, timeout = 10000) {
  return new Promise((resolve, reject) => execFile('git', args, { cwd, env: ENV, timeout, encoding: 'utf8', windowsHide: true },
    (err, stdout, stderr) => {
      if (!err) return resolve(stdout);
      reject(new Error(err.killed ? `timed out after ${timeout / 1000}s` : (stderr || err.message).trim().split('\n')[0]));
    }));
}

// Fetches, then reads every local branch's tracking state and the working tree.
async function inspect(dir) {
  const s = { dir, unknown: null, noRemote: false, dirty: false, branches: [], current: null, defaultBranch: 'main' };
  try {
    if (!(await git(dir, ['remote'])).trim()) s.noRemote = true;
    else await git(dir, ['fetch', '--all', '--quiet'], FETCH_TIMEOUT).catch((e) => { s.unknown = `fetch failed: ${e.message}`; });
    const refs = await git(dir, ['for-each-ref', '--format=%(refname:short)%09%(upstream:short)%09%(upstream:track)', 'refs/heads']);
    for (const line of refs.split('\n').filter(Boolean)) {
      const [name, upstream, track] = line.split('\t');
      const n = (word) => Number(new RegExp(`${word} (\\d+)`).exec(track)?.[1] ?? 0);
      s.branches.push({ name, upstream: track === '[gone]' ? '' : upstream, ahead: n('ahead'), behind: n('behind') });
    }
    s.current = (await git(dir, ['branch', '--show-current'])).trim() || null; // null: detached HEAD
    s.defaultBranch = (await git(dir, ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD']).catch(() => 'origin/main'))
      .trim().replace(/^origin\//, '');
    s.dirty = !!(await git(dir, ['--no-optional-locks', 'status', '--porcelain'])).trim(); // untracked files count
  } catch (e) {
    s.unknown ??= `cannot read git state: ${e.message}`;
  }
  return s;
}

function branchDrift(b) {
  if (!b.upstream) return 'no upstream';
  return [b.behind && `behind ${b.upstream} by ${b.behind}`, b.ahead && `ahead of ${b.upstream} by ${b.ahead}`]
    .filter(Boolean).join(', ');
}

// One repo's Drift. Current branch: behind, ahead, no upstream; default branch: behind, ahead.
// Where a Drift rule applies (Unknown, or a reported branch behind or ahead), one line points to global.md's rules
// and names the repo's Push policy and Pull policy, which pick among them; no upstream, no remote or uncommitted changes alone get none.
function report(s, p) {
  const lines = [];
  let rule = !!s.unknown;
  if (s.unknown) lines.push(`Unknown: ${s.unknown}`);
  if (s.noRemote) lines.push('no remote');
  else for (const b of s.branches) {
    const d = b.name === s.current ? branchDrift(b) : b.name === s.defaultBranch && b.upstream ? branchDrift(b) : '';
    if (!d) continue;
    lines.push(`branch ${b.name}: ${d}`);
    if (b.behind || b.ahead) rule = true;
  }
  if (s.dirty) lines.push('uncommitted changes');
  return { lines, rules: rule ? [`${POINTER}; this repo's Push policy is ${p.push} and its Pull policy is ${p.pull}.`] : [] };
}

const block = (title, r) => [`${title}:`, ...r.lines.map((l) => `- ${l}`), ...r.rules].join('\n');

// Whether two directories are in one repo, worktrees included; false when either is in none.
async function sameRepo(a, b) {
  const common = async (d) => fs.realpathSync(path.resolve(d, (await git(d, ['rev-parse', '--git-common-dir'])).trim()));
  return Promise.all([common(a), common(b)]).then(([x, y]) => x === y, () => false);
}

// The kit's real path, or null when there is none (only in tests: this hook runs from it); self: the session's repo is the kit.
async function kitDir(top) {
  let kit;
  try { kit = fs.realpathSync(KIT); } catch { return { kit: null, self: false }; }
  return { kit, self: await sameRepo(kit, top) };
}

// The repo's workflow.md against the local kit, by content: an old-format sha (the kit's HEAD then) with today's template passes.
// state: 'absent' (no workflow.md), 'unreadable', 'unmarked' (no `Template:` line), 'unknown' (its sha is not in the kit), 'old' or 'current'.
// line: what the Drift report says of it, only for 'unknown' and 'old'.
async function template(top, kit) {
  let first;
  try { first = fs.readFileSync(path.join(top, 'docs', 'agents', 'workflow.md'), 'utf8').split('\n')[0].trim(); } catch (e) {
    return { state: ['ENOENT', 'ENOTDIR'].includes(e.code) ? 'absent' : 'unreadable' };
  }
  const sha = /^Template: ([0-9a-f]{40})$/.exec(first)?.[1];
  if (!sha) return { state: 'unmarked' };
  if (!(await git(kit, ['cat-file', '-e', `${sha}^{commit}`]).then(() => true, () => false)))
    return { state: 'unknown', sha, line: `workflow.md: Template ${sha.slice(0, 7)} is not in the local kit, which may be behind` };
  const changed = await git(kit, ['diff', '--quiet', sha, 'HEAD', '--', 'templates/workflow.md']).then(() => false, () => true);
  return changed ? { state: 'old', line: "workflow.md: older than the kit's template; suggest /sync-workflow; run it only when the owner says so" } : { state: 'current' };
}

const sessionDir = (input) => input.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd(); // cwd first, as in the Guard: it names the worktree

// input: the SessionStart hook JSON; notes(top, kit, self): reminders, one line each, put after the template line.
async function session(input, notes) {
  const cwd = sessionDir(input);
  let top;
  try { top = (await git(cwd, ['rev-parse', '--show-toplevel'])).trim(); } catch { return null; } // not a repo: nothing to say
  const { kit: real, self } = await kitDir(top);
  const kit = self ? null : real;
  // In parallel: the kit's fetch shares the session repo's deadline.
  const [s, k, t, n] = await Promise.all([inspect(top), kit && inspect(kit), kit && template(top, kit), notes(top, real, self)]);
  const blocks = [];
  const r = report(s, policies(top));
  if (t?.line) r.lines.push(t.line);
  r.lines.push(...n);
  if (r.lines.length) blocks.push(block(`Drift check for ${top}`, r));
  const kr = k && report(k, policies(kit)); // the kit follows its own project.md
  if (kr?.lines.length) blocks.push(block(`Drift check for the kit (${kit})`, kr));
  return blocks.length ? blocks.join('\n') : null;
}

const unknown = (reason) => `Drift check: Unknown, ${reason}.\n${POINTER}.`;

// The owner's copy of the report, in Traditional Chinese: the facts only, since the `Per global.md` rules are the agent's.
// A line no pattern matches (a git error message) stays as it is.
const ZH = [
  [/^Drift check for the kit \((.*)\):$/, 'Drift 檢查：kit（$1）'],
  [/^Drift check for (.*):$/, 'Drift 檢查：$1'],
  [/^Drift check: Unknown, it did not finish within (\d+)s\.$/, 'Drift 檢查：無法確認，$1 秒內沒跑完。'],
  [/^Drift check: Unknown, the check itself failed \((.*)\)\.$/, 'Drift 檢查：無法確認，檢查本身失敗（$1）。'],
  [/^- Unknown: /, '- 無法確認：'],
  [/^- no remote$/, '- 沒有 remote'],
  [/^- uncommitted changes$/, '- 有未 commit 的變更'],
  [/^- workflow\.md: older than the kit's template; suggest \/sync-workflow; run it only when the owner says so$/, '- workflow.md 比 kit 的範本舊，建議跑 /sync-workflow'],
  [/^- workflow\.md: Template (\w+) is not in the local kit, which may be behind$/, '- workflow.md 的 Template $1 不在本機 kit 裡，kit 可能落後'],
  [/^- branch (.*?): /, '- 分支 $1：'],
  [/no upstream/, '沒有 upstream'],
  [/behind (\S+) by (\d+)/, '落後 $1 $2 個 commit'],
  [/, ahead of /, '、ahead of '],
  [/ahead of (\S+) by (\d+)/, '領先 $1 $2 個 commit'],
];
// more: another module's pairs, applied after these.
const zh = (text, more = []) => text.split('\n').filter((l) => !l.startsWith('Per global.md'))
  .map((l) => [...ZH, ...more].reduce((acc, [re, to]) => acc.replace(re, to), l)).join('\n');

// A directory holding a .git directory is a repo; nothing inside it is searched.
// A .git file is a linked worktree or submodule: its branches already count in its main repo.
// ponytail: symlinked and junction directories are not followed (no loop guard needed); list their targets as roots instead.
// Read without blocking: a Lead session's Overview scans beside the Drift check, and a slow disk must not stop that.
async function find(dir, repos, unreadable) {
  let entries;
  try { entries = await fs.promises.readdir(dir, { withFileTypes: true }); } catch { unreadable.push(dir); return; }
  const dotGit = entries.find((e) => e.name === '.git');
  if (dotGit) { if (dotGit.isDirectory()) repos.push(dir); return; }
  for (const e of entries) if (e.isDirectory() && e.name !== 'node_modules') await find(path.join(dir, e.name), repos, unreadable);
}

async function pool(items, n, fn) {
  const out = [];
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}

const USAGE = `Create ${ROOTS} with one directory per line, each holding your repos, e.g.\n  ${path.join(os.homedir(), 'proj')}`;

// The repos under the roots in ~/.claude/drift-roots, Retired ones left out (`found` counts them too).
async function scan() {
  const roots = [];
  const retired = [];
  // ponytail: case is folded on Windows only and symlinks are not resolved; use realpath if a ! line ever misses.
  const key = (p) => { const k = path.resolve(p); return process.platform === 'win32' ? k.toLowerCase() : k; };
  try {
    for (let l of fs.readFileSync(ROOTS, 'utf8').split(/\r?\n/).map((l) => l.trim())) {
      if (!l || l.startsWith('#')) continue;
      const retire = l.startsWith('!');
      l = (retire ? l.slice(1).trim() : l).replace(/^~(?=$|[\\/])/, os.homedir());
      if (retire) { if (l) retired.push(key(l)); } else roots.push(l); // a bare ! names nothing
    }
  } catch {}
  // A `!` line retires that directory and every repo under it: found and counted, never inspected.
  const isRetired = (dir) => {
    const k = key(dir);
    return retired.some((r) => k === r || k.startsWith(r.endsWith(path.sep) ? r : r + path.sep)); // a drive root ends in sep
  };
  if (!roots.length) return { error: `drift: no roots configured. ${USAGE}`, repos: [], missing: [], unreadable: [], found: 0 };
  let repos = [];
  let unreadable = [];
  const missing = [];
  for (const r of roots) {
    if (await fs.promises.stat(r).then((s) => s.isDirectory(), () => false)) await find(r, repos, unreadable);
    else missing.push(r);
  }
  const found = repos.length;
  repos = repos.filter((d) => !isRetired(d));
  unreadable = unreadable.filter((d) => !isRetired(d));
  return { roots, repos, missing, unreadable, found };
}

// Every local branch: behind, ahead, no upstream. Lists only repos with something to say, then the totals.
async function cli() {
  const { error, roots, repos, missing, unreadable, found } = await scan();
  if (error) { console.error(error); return 2; }
  for (const r of missing) console.log(`missing root: ${r}`);
  for (const d of unreadable) console.log(`${d}\n  Unknown: cannot read directory`);
  if (!found) { console.error(`drift: no git repos found under ${roots.join(', ')}. ${USAGE}`); return 2; }

  let kit = null;
  try { kit = fs.realpathSync(KIT); } catch {} // no kit on this device: no template check
  const totals = { drift: 0, unknown: unreadable.length, noRemote: 0, oldWorkflow: 0 };
  for (const s of await pool(repos, 8, async (d) => ({ ...(await inspect(d)), t: kit && (await template(d, kit)) }))) {
    const lines = [];
    if (s.unknown) lines.push(`Unknown: ${s.unknown}`);
    if (s.unknown || s.t?.state === 'unknown') totals.unknown++; // once per repo, as Drift is
    if (s.t?.line) lines.push(s.t.line);
    if (s.t?.state === 'old') totals.oldWorkflow++;
    if (s.noRemote) { lines.push('no remote'); totals.noRemote++; }
    const before = lines.length;
    if (!s.noRemote) for (const b of s.branches) { const d = branchDrift(b); if (d) lines.push(`branch ${b.name}: ${d}`); }
    if (s.dirty) lines.push('uncommitted changes');
    if (lines.length > before) totals.drift++;
    if (lines.length) console.log(`${s.dir}\n${lines.map((l) => `  ${l}`).join('\n')}`);
  }
  console.log(`${totals.drift} with Drift, ${totals.unknown} Unknown, ${totals.noRemote} no remote${totals.oldWorkflow ? `, ${totals.oldWorkflow} with an old workflow.md` : ''}; ${repos.length} repos scanned${found > repos.length ? `, ${found - repos.length} retired` : ''}`);
  return missing.length || totals.unknown || totals.drift ? 1 : 0;
}

module.exports = { ENV, git, sessionDir, sameRepo, kitDir, template, scan, pool, session, unknown, zh, cli, SESSION_DEADLINE };
