#!/usr/bin/env node
// The overview command: the Overview (CONTEXT.md) as one table in Traditional Chinese, and under it every item its work column counts, the same from any directory. hooks/overview.cjs reads it.
// Read-only, no fetch. Exit 0: done, a repo that cannot be read included (its cells are `?`). Exit 1: the whole Overview is Unknown, its reason on stderr. Exit 2: a usage error.
const overview = require('../hooks/overview.cjs');

if (process.argv.length > 2) { console.error('usage: overview'); process.exitCode = 2; }
else overview.read().then((o) => console.log(overview.table(o)), (e) => { console.error(`Unknown: ${e.message}`); process.exitCode = 1; });
