// The one place in the kit that reads a spec's header, the lines before its first blank line, CRLF or LF; hooks/audit-due.cjs (the Outcome audit count) and bin/run-record.cjs require it.
// skills/outcome-audit/SKILL.md section 2 **Merge** reads the header the same way: change both together. Never throws on a string.

// The lines before the first blank one.
const header = (text) => text.split(/\r?\n\r?\n/)[0];

// The trimmed value of the first `<key>:` line in the header, or null when there is none or it is empty.
const field = (text, key) => new RegExp(`^${key}:[ \\t]*(.*)$`, 'm').exec(header(text))?.[1].trim() || null;

module.exports = { header, field };
