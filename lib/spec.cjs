// The one place in the kit that reads a spec's header, the lines before its first `## ` heading, CRLF or LF; hooks/audit-due.cjs (the Outcome audit count), bin/run-record.cjs and bin/slugs.cjs require it.
// skills/outcome-audit/SKILL.md section 2 **Merge** reads the header the same way: change both together. Never throws on a string.

// The lines before the first `## ` heading: a title or a blank line may come before or between the `<key>:` lines.
const header = (text) => text.split(/^## /m)[0];

// The trimmed value of every `<key>:` line in the header, in order; '' for an empty one.
const fields = (text, key) => [...header(text).matchAll(new RegExp(`^${key}:[ \\t]*(.*)$`, 'gm'))].map((m) => m[1].trim());

// The first one's, or null when there is none or it is empty.
const field = (text, key) => fields(text, key)[0] || null;

module.exports = { header, field, fields };
