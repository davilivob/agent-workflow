#!/usr/bin/env node
// Guard: PreToolUse hook that backs the mechanical rules in global.md and workflow.md.
// Prints a deny/ask decision, or nothing to leave the call to the normal permission flow.
// Anything it cannot parse or check is let through: the written rule stays the source, this is the backstop.
// The exception is the shared reader lib/project.cjs: without it every push asks, and the ask says the policy is unknown.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
// The one reader of project.md's Push policy. Fails closed: without it every push asks, whatever the policy.
let project = null;
try { project = require('../lib/project.cjs'); } catch {}
// The one reader of knowledge_base.conf. Without it no Knowledge base is known, as with no conf.
let kbase = null;
try { kbase = require('../lib/knowledge-base.cjs'); } catch {}

const BRAINSTORM =
  'Guard: this repo follows the kit workflow — grill plus /to-spec replace superpowers:brainstorming. ' +
  'Do not retry; run the grill instead.';
const PUSH = 'Guard: this push waits for the owner (Push policy, global.md). Approve to push; deny to keep the commits on this device.';
const PUSH_UNKNOWN =
  "Guard: lib/project.cjs did not load, so this repo's Push policy is unknown and may be `owner`. " +
  'Approve only if docs/agents/project.md does not say `Push: owner`; deny to keep the commits on this device.';
const PUSH_REPO_OWNER =
  "Guard: this repo's Push policy is `owner` (docs/agents/project.md): every push belongs to the owner. " +
  'Do not retry; hand the command over.';
const PUSH_OWNER =
  'Guard: force, delete, tag, mirror and refspec pushes belong to the owner (global.md). ' +
  'Do not retry; hand the command over.';
const COMMIT =
  'Guard: on the main checkout `git commit` must take paths — other sessions share the index (global.md). ' +
  "Retry as `git commit <paths> -F - <<'EOF'` with the message in the heredoc, or `git commit -m <msg> -- <paths>`. " +
  'An amend that only rewrites the message, or an `--allow-empty` commit, takes `--only`.';

const KIT_EDIT =
  'Guard: a session outside the kit does not edit the kit, except one in the Knowledge base (workflow.md, Project lessons). ' +
  'Do not retry; file a Proposal with /send-issue to the kit instead.';
const KB_EDIT =
  'Guard: a session outside the Knowledge base writes into it only Notes, into its inbox (global.md). ' +
  'Do not retry elsewhere in it; write the Note into the inbox, or leave the change to a session in the Knowledge base.';

// Push options that do more than fast-forward the current branch: rewrite, delete, or push tags or other branches.
const PUSH_OWNER_LONG = new Set(['--force', '--force-with-lease', '--force-if-includes', '--delete', '--tags',
  '--follow-tags', '--mirror', '--all', '--branches', '--prune']);
// Options of `git push` that consume the next argument when not written as --opt=value; -o is its only short one.
const PUSH_VALUE_LONG = new Set(['--push-option', '--repo', '--receive-pack', '--exec']);

// Reads a push's arguments: owner is true when it is more than a plain fast-forward to its upstream (an owner-only
// flag, or a refspec with + or :, `HEAD:main` aside, which checkPush judges); refspecs are its positionals after the repository.
// ponytail: a bare tag name as refspec (`git push origin v1`), an abbreviated option (`--forc`) or a
// `-c remote.<r>.mirror=true` looks plain here; the ask still catches it.
function pushShape(args) {
  const positionals = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') { positionals.push(...args.slice(i + 1)); break; }
    if (a.startsWith('--')) {
      const name = a.split('=')[0];
      if (PUSH_OWNER_LONG.has(name)) return { owner: true };
      if (PUSH_VALUE_LONG.has(name) && !a.includes('=')) i++;
      continue;
    }
    if (a.startsWith('-') && a.length > 1) {
      const flags = a.slice(1).split('o')[0]; // -o takes the rest, or the next argument, as its value
      if (/[fd]/.test(flags)) return { owner: true };
      if (flags.length === a.length - 2) i++; // a bare trailing -o
      continue;
    }
    positionals.push(a);
  }
  const refspecs = positionals.slice(1); // the first positional is the repository
  return { owner: refspecs.some((r) => r !== 'HEAD:main' && /^\+|:/.test(r)), refspecs };
}

// The repo's Push policy, from project.md at its toplevel. Anything unreadable or unknown, or no reader, is `ask`.
function pushPolicy(cwd, globals) {
  if (!project) return 'ask';
  try { return project.policies(git(cwd, globals, ['rev-parse', '--show-toplevel'])[0]).push; } catch { return 'ask'; }
}

// One push's verdict: deny, ask, or null to let it through (`Push: auto`, a push of `main` from `main`, also written
// `HEAD` or `HEAD:main`). moved: the command switches branch first, so HEAD may not be today's when the push runs.
// ponytail: under auto the remote is not checked (`git push <other remote> main` passes), nor push.default=matching,
// which makes a bare `git push` push every same-named branch; check the remote against @{u} if that is ever seen.
function checkPush(args, cwd, globals, moved) {
  const shape = pushShape(args);
  if (shape.owner) return ['deny', PUSH_OWNER];
  const policy = pushPolicy(cwd, globals);
  if (policy === 'owner') return ['deny', PUSH_REPO_OWNER];
  const plain = moved ? ['main'] : ['main', 'HEAD', 'HEAD:main'];
  if (policy === 'auto' && shape.refspecs.every((r) => plain.includes(r)) && shape.refspecs.length <= 1) {
    try { if (git(cwd, globals, ['branch', '--show-current'])[0] === 'main') return null; } catch {}
  }
  if (shape.refspecs.includes('HEAD:main')) return ['deny', PUSH_OWNER];
  return ['ask', project ? PUSH : PUSH_UNKNOWN];
}

// Options of `git commit` that consume the next argument when not written as --opt=value.
const VALUE_LONG = new Set(['--message', '--file', '--reuse-message', '--reedit-message', '--author', '--date',
  '--template', '--fixup', '--squash', '--trailer', '--cleanup', '--pathspec-from-file']);
const VALUE_SHORT = 'mFCct';
// git's own options before the subcommand that consume the next argument.
const GIT_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--config-env']);

// Splits a shell command into segments (&&, ||, ;, |, &, parentheses, newline) of unquoted words.
// Heredoc bodies and redirection targets are dropped. Throws on unbalanced quotes.
function segments(cmd) {
  const segs = [[]];
  const heredocs = [];
  let tok = null;
  let q = null;
  const push = () => { if (tok !== null) segs[segs.length - 1].push(tok); tok = null; };
  const split = () => { push(); if (segs[segs.length - 1].length) segs.push([]); };
  const word = (i) => { // reads one (possibly quoted) word starting at i; returns [word, next index]
    while (cmd[i] === ' ' || cmd[i] === '\t') i++;
    let w = '';
    let wq = null;
    for (; i < cmd.length; i++) {
      const c = cmd[i];
      if (wq) { if (c === wq) wq = null; else w += c; continue; }
      if (c === "'" || c === '"') { wq = c; continue; }
      if (/[\s;&|()<>]/.test(c)) break;
      w += c;
    }
    return [w, i];
  };
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (q) {
      if (c === q) q = null;
      else if (c === '\\' && q === '"' && i + 1 < cmd.length) tok += cmd[++i];
      else tok += c;
      continue;
    }
    if (c === "'" || c === '"') { q = c; tok = tok ?? ''; continue; }
    if (c === '\\' && i + 1 < cmd.length) {
      if (cmd[i + 1] === '\n') { i++; push(); continue; } // line continuation
      tok = (tok ?? '') + cmd[++i];
      continue;
    }
    if (c === '<' && cmd[i + 1] === '<' && cmd[i + 2] !== '<') { // heredoc: remember the delimiter
      push();
      i += 2;
      const strip = cmd[i] === '-';
      if (strip) i++;
      const [delim, next] = word(i);
      heredocs.push({ delim, strip });
      i = next - 1;
      continue;
    }
    if (c === '<' || c === '>') { // redirection: drop a bare fd number before it and the target after it
      if (tok !== null && /^\d+$/.test(tok)) tok = null;
      push();
      while (cmd[i + 1] === '<' || cmd[i + 1] === '>' || cmd[i + 1] === '|') i++;
      if (cmd[i + 1] === '&') { i++; while (/[\d-]/.test(cmd[i + 1] ?? '')) i++; continue; }
      const [, next] = word(i + 1);
      i = next - 1;
      continue;
    }
    if (c === '#' && tok === null) { // comment: skip to just before the newline
      const nl = cmd.indexOf('\n', i);
      i = (nl === -1 ? cmd.length : nl) - 1;
      continue;
    }
    if (c === '\n') {
      split();
      while (heredocs.length) { // skip each pending heredoc body up to its delimiter line
        const { delim, strip } = heredocs.shift();
        let end = cmd.indexOf('\n', i + 1);
        for (;;) {
          const line = cmd.slice(i + 1, end === -1 ? cmd.length : end);
          i = end === -1 ? cmd.length : end;
          if ((strip ? line.replace(/^\t+/, '') : line) === delim || end === -1) break;
          end = cmd.indexOf('\n', i + 1);
        }
      }
      continue;
    }
    if (/[;&|()]/.test(c)) { split(); continue; }
    if (c === ' ' || c === '\t') { push(); continue; }
    tok = (tok ?? '') + c;
  }
  if (q) throw new Error('unbalanced quote');
  push();
  return segs.filter((s) => s.length);
}

// Reads `git [global options] <sub> <args>` from one segment; null when the segment is not git.
function gitCall(seg) {
  let i = 0;
  while (i < seg.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(seg[i])) i++; // leading VAR=value
  if (!/^git(\.exe)?$/.test(path.basename(seg[i] ?? ''))) return null;
  i++;
  const globals = [];
  while (i < seg.length && seg[i].startsWith('-')) {
    globals.push(seg[i]);
    if (GIT_VALUE.has(seg[i]) && i + 1 < seg.length) globals.push(seg[++i]);
    i++;
  }
  return { globals, sub: seg[i], args: seg.slice(i + 1) };
}

function commitShape(args) {
  const s = { paths: false, all: false, amend: false, empty: false, only: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') { s.paths = s.paths || i + 1 < args.length; break; }
    if (a.startsWith('--')) {
      const name = a.split('=')[0];
      if (name === '--all') s.all = true;
      else if (name === '--amend') s.amend = true;
      else if (name === '--allow-empty') s.empty = true;
      else if (name === '--only') s.only = true;
      else if (name === '--pathspec-from-file') s.paths = true;
      if (VALUE_LONG.has(name) && !a.includes('=')) i++;
      continue;
    }
    if (a.startsWith('-') && a.length > 1) {
      for (let j = 1; j < a.length; j++) {
        const f = a[j];
        if (f === 'a') s.all = true;
        else if (f === 'o') s.only = true;
        if (VALUE_SHORT.includes(f)) { if (j === a.length - 1) i++; break; }
      }
      continue;
    }
    s.paths = true;
  }
  return s;
}

function git(cwd, globals, args) {
  return execFileSync('git', [...globals, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    .split('\n').map((l) => l.trim());
}

// True when git lets a pathless commit through here: a linked worktree, or a merge,
// cherry-pick or revert in progress (git refuses a partial commit there).
function pathlessOk(cwd, globals) {
  const [gitDir, common, ...heads] = git(cwd, globals, ['rev-parse', '--path-format=absolute', '--git-dir',
    '--git-common-dir', '--git-path', 'MERGE_HEAD', '--git-path', 'CHERRY_PICK_HEAD', '--git-path', 'REVERT_HEAD']);
  if (fs.realpathSync(gitDir) !== fs.realpathSync(common)) return true;
  return heads.slice(0, 3).some((h) => fs.existsSync(h));
}

// A leading ~, $HOME or ${HOME}, as the shell expands it.
const expandHome = (p) => p.replace(/^(~|\$HOME|\$\{HOME\})(?=\/|$)/, () => os.homedir());

// A push as the ask shows it: the command and the repo it runs in, so the owner sees what a long command hides.
function pushLine(call, cwd) {
  const globals = call.globals.map(expandHome);
  let where = 'a repo the Guard cannot read';
  try { where = git(cwd, globals, ['rev-parse', '--show-toplevel'])[0]; } catch {}
  return `\`${['git', ...call.globals, 'push', ...call.args].join(' ')}\` in ${where}`;
}

function checkBash(command, cwd) {
  let dir = cwd;
  let pushDir = cwd; // dir with ~ expanded; for pushes only, so the commit check denies nothing it let through before
  let moved = false;
  const asks = []; // every push that asks: approving the command approves them all
  for (const seg of segments(command)) {
    if (seg[0] === 'cd' && seg.length === 2) {
      dir = path.resolve(dir, seg[1]);
      pushDir = path.resolve(pushDir, expandHome(seg[1]));
      continue;
    }
    const call = gitCall(seg);
    if (!call) continue;
    if (call.sub === 'checkout' || call.sub === 'switch') moved = true;
    if (call.sub === 'push') { // the strictest push in the command wins
      const v = checkPush(call.args, pushDir, call.globals.map(expandHome), moved);
      if (v?.[0] === 'deny') return v;
      if (v) asks.push([pushLine(call, pushDir), v[1]]);
      continue;
    }
    if (call.sub !== 'commit') continue;
    const s = commitShape(call.args);
    // --only with --amend or --allow-empty needs no paths and commits nothing staged (git-commit(1)).
    if ((s.paths && !s.all) || ((s.amend || s.empty) && s.only)) continue;
    try { if (pathlessOk(dir, call.globals)) continue; } catch { continue; }
    return ['deny', COMMIT];
  }
  return asks.length ? ['ask', `${asks[0][1]}\nPush: ${asks.map(([line]) => line).join('; ')}`] : null;
}

function checkSkill(skill, dir) {
  if (skill !== 'superpowers:brainstorming') return null;
  let root = dir;
  try { root = git(dir, [], ['rev-parse', '--show-toplevel'])[0] || dir; } catch {}
  const marked = ['docs/agents/workflow.md', 'templates/workflow.md'].some((f) => fs.existsSync(path.join(root, f)));
  return marked ? ['deny', BRAINSTORM] : null;
}

// Resolves symlinks and letter case (.native) in the longest existing prefix, so a file not yet written still compares.
function real(p) {
  const rest = [];
  for (;;) {
    try { return path.join(fs.realpathSync.native(p), ...rest); } catch {}
    const up = path.dirname(p);
    if (up === p) return path.join(p, ...rest);
    rest.unshift(path.basename(p));
    p = up;
  }
}
const inside = (p, dir) => p === dir || p.startsWith(dir + path.sep);

// Denies an edit to the kit from a session whose cwd is in neither Lead repo: the kit or the Knowledge base (checkout or worktrees).
// ponytail: Edit/Write/NotebookEdit only, and cwd follows a `cd`; a Bash write to the kit passes. Add a Bash check if that is ever seen.
function checkEdit(file, cwd) {
  if (!file) return null;
  const kit = real(path.join(os.homedir(), '.claude', 'kit'));
  const target = real(path.resolve(cwd, file));
  const kb = kbase?.knowledgeBase();
  if (inside(target, kit) && !inside(real(cwd), kit) && !(kb && inside(real(cwd), real(kb.repo)))) return ['deny', KIT_EDIT];
  return checkKnowledgeBase(target, cwd);
}

// The Knowledge base's repo= and inbox=, resolved; null when either is missing or repo= is no directory.
function knowledgeBase() {
  const kb = kbase?.knowledgeBase();
  if (!kb?.inbox) return null;
  const repo = real(kb.repo);
  return { repo, inbox: real(path.resolve(repo, kb.inbox)) };
}

// Denies an edit to the Knowledge base outside its inbox from a session whose cwd is not in it (its checkout or worktrees).
// ponytail: same ceiling as the kit check: a Bash write passes.
function checkKnowledgeBase(target, cwd) {
  const kb = knowledgeBase();
  if (!kb || !inside(target, kb.repo) || inside(target, kb.inbox) || inside(real(cwd), kb.repo)) return null;
  return ['deny', KB_EDIT];
}

try {
  const input = JSON.parse(fs.readFileSync(0, 'utf8'));
  const cwd = input.cwd || process.cwd();
  const t = input.tool_input || {};
  const verdict =
    input.tool_name === 'Bash' ? checkBash(String(t.command ?? ''), cwd)
    : input.tool_name === 'Skill' ? checkSkill(t.skill, process.env.CLAUDE_PROJECT_DIR || cwd)
    : ['Edit', 'Write', 'NotebookEdit'].includes(input.tool_name) ? checkEdit(t.file_path ?? t.notebook_path, cwd)
    : null;
  if (verdict) {
    process.stdout.write(JSON.stringify({ hookSpecificOutput: {
      hookEventName: 'PreToolUse', permissionDecision: verdict[0], permissionDecisionReason: verdict[1] } }));
  }
} catch {
  // ponytail: fail open — a parser gap must never block the agent
}
