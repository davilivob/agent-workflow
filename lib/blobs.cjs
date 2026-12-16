// Many files' text at a revision, for hooks/audit-due.cjs and bin/slugs.cjs.
const { execFile } = require('child_process');

// Each `<rev>:<path>`'s text, '' for a missing one, from one `git cat-file --batch`.
function blobs(cwd, specs, env = process.env) {
  return new Promise((resolve, reject) => {
    const c = execFile('git', ['cat-file', '--batch'], { cwd, env, timeout: 10000, encoding: 'buffer', maxBuffer: 1 << 26, windowsHide: true },
      (err, out) => {
        if (err) return reject(err);
        const texts = [];
        for (let i = 0; i < out.length;) {
          const nl = out.indexOf(10, i);
          const size = Number(/ blob (\d+)$/.exec(out.toString('utf8', i, nl))?.[1] ?? -1);
          if (size < 0) { texts.push(''); i = nl + 1; continue; } // missing
          texts.push(out.toString('utf8', nl + 1, nl + 1 + size));
          i = nl + 2 + size;
        }
        resolve(texts);
      });
    c.stdin.on('error', () => {}); // git exiting early: its error reaches the callback
    c.stdin.end(specs.map((s) => `${s}\n`).join(''));
  });
}

module.exports = { blobs };
