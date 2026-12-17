// Overview (CONTEXT.md): every repo under ~/.claude/drift-roots, with what is due or waiting in each. bin/overview.cjs prints it in markdown; a Lead session opens with its summary.
// Loading it runs nothing. Read live, without a fetch, writing nothing. What cannot be read is `?` with its reason, never blank.
// It judges nothing itself: hooks/drift-check.cjs scans and compares workflow.md, hooks/audit-due.cjs tells the audits, bin/slugs.cjs the specs, Claims and Issues.
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const check = require('./drift-check.cjs');
const audit = require('./audit-due.cjs');
const { knowledgeBase } = require('../lib/knowledge-base.cjs');

const SUMMARY_DEADLINE = 15000; // under the Drift check's SESSION_DEADLINE, so a slow repo never costs the session its Drift report
const SLUGS_TIMEOUT = 30000; // gh or tea hanging on one repo must not hang the `overview` command
const NONE = '─';
// What `slugs` groups each entry under, in the order shown; then the two lists it keeps apart.
const WORK = { 'In progress': '進行中', 'Needs a plan': '待寫 plan', Ready: '可開工', Blocked: '卡住', 'Awaiting OS-bound verification': '等指定作業系統驗證', 'Status unclear': '狀態不明' };
const DISPOSITION = '待處置';
const DRAFTS = '寫作中 spec'; // not committed yet: still being written, not waiting for the owner

// A CLI's error as one line: its first two lines, since the second often holds the cause.
const oneLine = (text) => text.replace(/^Unknown: /, '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 2).join('：');

// The repo's `slugs` output, or { unknown }.
function slugs(dir) {
  return new Promise((resolve) => execFile(process.execPath, [path.join(__dirname, '..', 'bin', 'slugs.cjs')],
    { cwd: dir, env: check.ENV, timeout: SLUGS_TIMEOUT, encoding: 'utf8', maxBuffer: 1 << 28, windowsHide: true }, (err, out, stderr) => {
      if (err) return resolve({ unknown: err.killed ? `${SLUGS_TIMEOUT / 1000} 秒內沒讀完` : oneLine(stderr || err.message) });
      try { resolve(JSON.parse(out)); } catch (e) { resolve({ unknown: e.message }); }
    }));
}

// The kinds of Claim `slugs` names, as the detail notes them; `executing` is the usual one and goes without.
const CLAIM = { 'writing the plan': '寫 plan 中', 'queued in a Batch run': '排在 Batch run', probing: 'probe 中' };
// What one `slugs` entry is, in a line: its spec's title, and what is unusual about it.
function about(e) {
  if (e.spec !== 'committed') return withNotes(e.spec === 'none' ? '沒有 spec' : 'spec 還沒 commit', [CLAIM[e.claim?.kind]]);
  return withNotes(e.title ?? '沒有標題', [CLAIM[e.claim?.kind], e.status === null ? '沒有 Status' : e.status !== 'ready-for-agent' && `Status: ${e.status}`]);
}
const withNotes = (text, notes) => { const n = notes.filter(Boolean); return n.length ? `${text}（${n.join('、')}）` : text; };

const SYNC = { absent: '未採用', old: '過舊', current: NONE }; // any other state is `?`
function syncUnknown({ state, sha }) {
  if (state === 'unmarked') return 'workflow.md 沒有 `Template:` 行';
  if (state === 'unknown') return `workflow.md 的 Template ${sha.slice(0, 7)} 不在本機 kit 裡，kit 可能落後`;
  return state === 'no kit' ? '這台裝置沒有 ~/.claude/kit' : '讀不到 workflow.md';
}

// One repo: { sync, audits, work, items, issues, why }. audits: the due ones' names, with one `?` when any is Unknown; work: count per label, null when Unknown; items: what it counts, each { label, slug, at, text }; issues: their number, null when Unknown; why: [what, reason] per `?`.
async function row(dir) {
  const { kit, self } = await check.kitDir(dir);
  const [t, audits, s] = await Promise.all([
    self ? { state: 'current' } : kit ? check.template(dir, kit) : { state: 'no kit' }, // the kit is the template's source
    audit.due(dir, kit, self), slugs(dir)]);
  const r = { sync: SYNC[t.state] ?? '?', audits: audits.filter((a) => a.line).map((a) => a.name), work: null, items: [], issues: null, why: [] };
  if (r.sync === '?') r.why.push(['sync', syncUnknown(t)]);
  const untold = audits.filter((a) => a.unknown);
  if (untold.length) r.audits.push('?');
  for (const a of untold) r.why.push([`${a.name} audit`, oneLine(a.unknown)]);
  if (s.unknown) { r.why.push(['工作與 Issue', s.unknown]); return r; }
  r.work = Object.fromEntries(Object.values(WORK).map((l) => [l, 0]));
  r.items = [
    ...s.slugs.map((e) => ({ label: WORK[e.group] ?? e.group, slug: e.slug, at: e.claim?.lastMoved, text: about(e) })), // a group added to slugs later shows under its own name
    ...s.awaitingDisposition.map((d) => ({ label: DISPOSITION, slug: d.slug, at: d.date, text: d.recommendations === null ? '' : `${d.recommendations} 項建議` })),
    ...s.uncommittedSpecs.map((slug) => ({ label: DRAFTS, slug, text: '' }))];
  for (const { label } of r.items) r.work[label] = (r.work[label] ?? 0) + 1;
  if (s.issues.unknown) r.why.push(['Issue', oneLine(s.issues.unknown)]);
  else r.issues = s.issues.list.length;
  return r;
}
const unread = (reason) => ({ sync: '?', audits: ['?'], work: null, items: [], issues: null, why: [['全部', reason]] });

// Every repo's row, in scan order: { rows, missing, unreadable, retired }. With `until`, whatever is not read by then is Unknown. Throws, its reason in Chinese, when nothing can be told.
async function read(until) {
  let s = null;
  const done = new Map();
  const all = (async () => {
    s = await check.scan();
    await check.pool(s.repos, 8, async (d) => { done.set(d, await row(d).catch((e) => unread(oneLine(e.message)))); });
  })();
  await (until ? Promise.race([all, new Promise((r) => { setTimeout(r, Math.max(0, until - Date.now())).unref(); })]) : all);
  if (!s) throw new Error('時限內沒掃完 ~/.claude/drift-roots 底下的目錄');
  if (s.error) throw new Error('沒有 ~/.claude/drift-roots，或裡面沒有列出任何目錄');
  if (!s.found) throw new Error(`~/.claude/drift-roots 列出的目錄底下找不到 repo（${s.roots.join('、')}）`);
  // A repo's name is its path under its root; one that two roots share is shown by its full path.
  const root = (d) => s.roots.find((r) => !path.relative(r, d).startsWith('..') && !path.isAbsolute(path.relative(r, d)));
  const short = s.repos.map((d) => path.relative(root(d), d) || path.basename(d));
  const name = (d, i) => (short.filter((n) => n === short[i]).length > 1 ? d.replace(os.homedir(), '~') : short[i]);
  return { rows: s.repos.map((d, i) => ({ name: name(d, i), ...(done.get(d) ?? unread('時限內沒讀完')) })),
    missing: s.missing, unreadable: s.unreadable, retired: s.found - s.repos.length };
}

const working = (work) => Object.entries(work).filter(([, n]) => n);

// The Overview in markdown, as Continue reports a repo: what can be picked, by group, then upkeep, Issues and what cannot be told. A repo with nothing in any of them is not named.
function report({ rows, missing, unreadable, retired }) {
  const out = [];
  const section = (title, lines) => { if (lines.length) out.push('', `**${title}**`, ...lines); };
  // Each group: the last moved first, then those with no time, in scan order.
  const items = rows.flatMap((r) => r.items.map((i) => ({ ...i, name: r.name, at: i.at ? Date.parse(i.at) : 0 }))).sort((a, b) => b.at - a.at);
  const line = (i) => `- ${i.name} \`${i.slug}\`${i.text ? ` — ${i.text}` : ''}${i.at ? ` · ${new Date(i.at).toLocaleDateString('sv')}` : ''}`; // sv: YYYY-MM-DD, in local time
  for (const l of new Set([...Object.values(WORK), DISPOSITION, DRAFTS, ...items.map((i) => i.label)])) section(l, items.filter((i) => i.label === l).map(line));
  if (!items.length && rows.every((r) => r.work)) out.push('', '工作：沒有待做的'); // a repo not read could hold some: 無法確認 says so
  const names = (has) => rows.filter(has).map((r) => r.name).join('、');
  const upkeep = [...new Set(rows.flatMap((r) => r.audits.filter((a) => a !== '?')))].map((a) => `- ${a} audit 到期：${names((r) => r.audits.includes(a))}`);
  for (const [state, text] of [[SYNC.old, 'workflow.md 過舊'], [SYNC.absent, '未採用']]) { const who = names((r) => r.sync === state); if (who) upkeep.push(`- ${text}：${who}`); }
  if (upkeep.length) section('維護', upkeep); else if (rows.every((r) => r.sync !== '?' && !r.audits.includes('?'))) out.push('', '維護：沒有到期的');
  const issues = rows.filter((r) => r.issues).sort((a, b) => b.issues - a.issues).map((r) => `${r.name} ${r.issues}`);
  if (issues.length) out.push('', `**Issue**：${issues.join('、')}`);
  section('無法確認', [...missing.map((d) => `- ${d}：目錄不存在`), ...unreadable.map((d) => `- ${d}：讀不到目錄`),
    ...rows.flatMap((r) => r.why.map(([what, reason]) => `- ${r.name} 的 ${what}：${reason}`))]);
  if (retired) out.push('', `${retired} 個 retired 沒有檢查`);
  return out.slice(1).join('\n');
}

function summary({ rows, missing, unreadable }) {
  const count = (has) => rows.filter(has).length;
  const line = (items, none, unknown) => {
    const dirs = missing.length + unreadable.length; // what is under them is in neither line
    return [...(items.length ? items : [none]), unknown && `${unknown} 個 repo 無法確認`, dirs && `${dirs} 個目錄無法確認`].filter(Boolean).join('、');
  };
  const due = (r) => r.audits.filter((a) => a !== '?').length;
  const audits = rows.reduce((n, r) => n + due(r), 0);
  const old = count((r) => r.sync === SYNC.old);
  const work = {};
  for (const r of rows) for (const [l, n] of Object.entries(r.work ?? {})) work[l] = (work[l] ?? 0) + n;
  const issues = rows.reduce((n, r) => n + (r.issues ?? 0), 0);
  return [
    `維護：${line([audits && `${audits} 項 audit 到期（${count(due)} 個 repo）`, old && `${old} 個 repo 的 workflow.md 過舊`].filter(Boolean),
      '沒有到期的', count((r) => r.sync === '?' || r.audits.includes('?')))}`,
    `工作：${line([...working(work).map(([l, n]) => `${n} 項${/^\w/.test(l) ? ' ' : ''}${l}`), issues && `${issues} 個 Issue`].filter(Boolean),
      '沒有待做的', count((r) => !r.work || r.issues === null))}`,
  ].join('\n');
}

const LEAD = 'This is a Lead session: set the Session title\'s Phase to `lead`. To show the whole Overview, or once the owner has picked items from it, use the `overview` skill; start nothing before the owner picks.';

// A Lead session's opening: { text, agent }, text for both readers and agent for the agent alone; null in any other session.
async function brief(input) {
  const until = Date.now() + SUMMARY_DEADLINE;
  const dir = check.sessionDir(input);
  const { self } = await check.kitDir(dir);
  const kb = self ? null : knowledgeBase();
  if (!self && !(kb && await check.sameRepo(kb.repo, dir))) return null;
  return { text: await read(until).then(summary).catch((e) => `Overview：無法確認，${oneLine(e.message)}`), agent: LEAD };
}

module.exports = { read, report, brief };
