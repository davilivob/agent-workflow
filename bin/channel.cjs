#!/usr/bin/env node
// The channel command: a repo's Issues read and written through its Channel (CONTEXT.md), `gh` on github.com, `tea` on any other host.
//   channel list [--limit <n>]                  open Issues as a JSON array of {number, createdAt, title, body}; --limit defaults to 200
//   channel state <n>                           `open` or `closed`
//   channel check                               exit 0 when the repo can be reached
//   channel create --title <t> --body-file <f>  the new Issue's URL
//   channel comment <n> --body-file <f>         the comment's URL, when the CLI gives one
//   channel close <n> --body-file <f>           comment with the file, then close
//   --repo <owner/repo>          that repo on this repo's origin host (default: this repo's origin)
//   --repo <host>/<owner>/<repo> or an origin URL: that host
// Exit 0: done. Exit 1: Unknown, its reason on stderr; never read as an empty list or a closed Issue. Exit 2: a usage error.
const fs = require('fs');
const { spawnSync } = require('child_process');

class Usage extends Error {}
class Unknown extends Error {}

const USAGE = 'usage: channel <list [--limit <n>] | state <n> | check | create --title <t> --body-file <f> | comment <n> --body-file <f> | close <n> --body-file <f>> [--repo <owner/repo> | <host>/<owner>/<repo> | <origin URL>]';
const NEEDS = { list: [], state: ['n'], check: [], create: ['title', 'body-file'], comment: ['n', 'body-file'], close: ['n', 'body-file'] };
const FLAGS = { list: ['limit'], state: [], check: [], create: ['title', 'body-file'], comment: ['body-file'], close: ['body-file'] };

function parseArgs(argv) {
  const o = { sub: argv[0] };
  if (!(o.sub in NEEDS)) throw new Usage(USAGE);
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) {
      if (!NEEDS[o.sub].includes('n') || o.n !== undefined) throw new Usage(`unexpected argument: ${a}`);
      if (!/^[1-9]\d*$/.test(a)) throw new Usage(`not an Issue number: ${a}`);
      o.n = a;
      continue;
    }
    const k = a.slice(2);
    if (k !== 'repo' && !FLAGS[o.sub].includes(k)) throw new Usage(`unknown argument for ${o.sub}: ${a}`);
    const v = argv[++i];
    if (v === undefined) throw new Usage(`${a} needs a value`);
    o[k] = v;
  }
  for (const k of NEEDS[o.sub]) if (o[k] === undefined) throw new Usage(k === 'n' ? `${o.sub} needs an Issue number` : `${o.sub} needs --${k}`);
  o.limit = o.limit ?? '200';
  if (!/^[1-9]\d*$/.test(o.limit)) throw new Usage(`--limit is not a positive number: ${o.limit}`);
  if (o['body-file'] !== undefined) {
    try { o.body = fs.readFileSync(o['body-file'], 'utf8'); } catch (e) { throw new Usage(`cannot read --body-file: ${e.message}`); }
  }
  return o;
}

// An origin URL (https://host/o/r, git@host:o/r, ssh://git@host:22/o/r) or host/o/r → { host, slug }; null when it is neither.
// An http(s) port stays in the host, as a tea login's URL carries it; an ssh port is not the web host's.
function parseRemote(s) {
  const m = /^(?:([a-z+]+):\/\/)?(?:[^@/]+@)?([^/:]+)(:\d+)?[:/]([^/:]+\/[^/:]+?)(?:\.git)?\/?$/.exec(s.trim());
  const port = /^https?$/.test(m?.[1]) && m[3] ? m[3] : '';
  return m && { host: (m[2] + port).toLowerCase(), slug: m[4] };
}

function origin() {
  const r = spawnSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Unknown('this repo has no origin, so it has no Channel');
  const p = parseRemote(r.stdout);
  if (!p) throw new Unknown(`origin is not a repo URL: ${r.stdout.trim()}`);
  return p;
}

function target(repo) {
  if (repo === undefined) return origin();
  if (/^[^/:\s]+\/[^/:\s]+$/.test(repo)) return { host: origin().host, slug: repo };
  const p = parseRemote(repo);
  if (!p) throw new Usage(`--repo is neither <owner/repo>, <host>/<owner>/<repo> nor an origin URL: ${repo}`);
  return p;
}

// Runs a CLI and returns its stdout; anything but exit 0 is Unknown, with the CLI's own error output.
// A read that hangs is killed here: nothing above can do it, since killing `slugs` or a hook leaves its gh or tea running. A write is left alone: one killed midway may already be posted, and a retry would post it twice.
const READ_TIMEOUT = 20000;
function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: ['list', 'state', 'check'].includes(process.argv[2]) ? READ_TIMEOUT : 0 });
  if (r.error?.code === 'ETIMEDOUT') throw new Unknown(`${cmd} did not answer within ${READ_TIMEOUT / 1000}s`);
  if (r.error) throw new Unknown(r.error.code === 'ENOENT' ? `${cmd} is not installed` : `${cmd} did not run: ${r.error.message}`);
  if (r.status !== 0) throw new Unknown(`${cmd} ${args[0]} ${args[1]} failed (exit ${r.status})\n${(r.stderr || r.stdout).trim()}`);
  return r.stdout;
}

function json(cmd, out) {
  try { return JSON.parse(out); } catch { throw new Unknown(`${cmd} did not print JSON:\n${out.trim()}`); }
}
function list(cmd, out) {
  const a = json(cmd, out);
  if (!Array.isArray(a)) throw new Unknown(`${cmd} did not print a list:\n${out.trim()}`);
  return a;
}
function state(cmd, out) {
  const s = String(json(cmd, out).state).toLowerCase();
  if (s !== 'open' && s !== 'closed') throw new Unknown(`${cmd} gave neither open nor closed:\n${out.trim()}`);
  return s;
}

const firstUrl = (out) => (/https?:\/\/\S+/.exec(out) || [out.trim()])[0];

function teaLogin(host) {
  const howTo = `install tea, then: tea login add --name ${host} --url https://${host} --token <token>  (the token is from the Gitea's Settings > Applications; add --insecure only if the host's certificate is not trusted)`;
  let logins;
  try { logins = json('tea', run('tea', ['logins', 'list', '-o', 'json'])); } catch (e) { throw new Unknown(`${e.message}\n${howTo}`); }
  const hostOf = (u) => { try { return new URL(u).host.toLowerCase(); } catch { return null; } };
  const login = Array.isArray(logins) && logins.find((l) => hostOf(l.url) === host);
  if (!login) throw new Unknown(`no tea login for ${host}\n${howTo}`);
  return login.name;
}

const github = (slug, o) => ({
  list: () => list('gh', run('gh', ['issue', 'list', '-R', slug, '--state', 'open', '--limit', o.limit, '--json', 'number,createdAt,title,body']))
    .map(({ number, createdAt, title, body }) => ({ number, createdAt, title, body })),
  state: () => state('gh', run('gh', ['issue', 'view', o.n, '-R', slug, '--json', 'state'])),
  check: () => { run('gh', ['repo', 'view', slug, '--json', 'nameWithOwner']); },
  create: () => firstUrl(run('gh', ['issue', 'create', '-R', slug, '--title', o.title, '--body-file', o['body-file']])),
  comment: () => firstUrl(run('gh', ['issue', 'comment', o.n, '-R', slug, '--body-file', o['body-file']])),
  close: () => { run('gh', ['issue', 'close', o.n, '-R', slug, '--comment', o.body]); },
});

const gitea = (slug, login, o) => {
  const r = ['-r', slug, '-l', login];
  return {
    list: () => list('tea', run('tea', ['issues', 'list', ...r, '--state', 'open', '--limit', o.limit, '-o', 'json', '-f', 'index,created,title,body']))
      .map(({ index, created, title, body }) => ({ number: Number(index), createdAt: created, title, body })),
    state: () => state('tea', run('tea', ['issues', o.n, ...r, '--comments=false', '-o', 'json'])),
    check: () => { run('tea', ['issues', 'list', ...r, '--state', 'open', '--limit', '1', '-o', 'json', '-f', 'index']); },
    create: () => firstUrl(run('tea', ['issues', 'create', ...r, '-t', o.title, '--description-file', o['body-file']])),
    comment: () => firstUrl(run('tea', ['comments', 'add', o.n, ...r, '-d', o.body])),
    close: () => {
      run('tea', ['comments', 'add', o.n, ...r, '-d', o.body]);
      try { run('tea', ['issues', 'close', o.n, ...r]); } catch (e) {
        e.message += `\nthe comment is already on #${o.n}: close it with tea issues close ${o.n} ${r.join(' ')}, not channel close, or the comment is posted twice`;
        throw e;
      }
    },
  };
};

function main() {
  const o = parseArgs(process.argv.slice(2));
  const { host, slug } = target(o.repo);
  const ops = host === 'github.com' ? github(slug, o) : gitea(slug, teaLogin(host), o);
  const out = ops[o.sub]();
  if (o.sub === 'list') process.stdout.write(`${JSON.stringify(out, null, 2)}\n`);
  else if (out) process.stdout.write(`${out}\n`);
}

try { main(); } catch (e) {
  if (e instanceof Usage) { process.stderr.write(`${e.message}\n`); process.exit(2); }
  // any other error is a bug in channel, still Unknown to the caller: never read as an empty list or a closed Issue
  process.stderr.write(`Unknown: ${e instanceof Unknown ? e.message : `channel failed: ${e.stack}`}\n`);
  process.exit(1);
}
