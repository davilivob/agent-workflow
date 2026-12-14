// Language check: blocks the end of a turn whose replies hold a paragraph in English, not the reply language, so the agent re-sends it.
// Loading it runs nothing.
const transcripts = require('../lib/transcript.cjs');

// Reply language at the end of a turn: the --prompt line is a reminder, this is the check (#7).
// A paragraph is English when, outside code, it has at least 8 Latin words and fewer Han characters than words:
// a Chinese paragraph full of glossary terms still has far more Han characters than words.
function english(text) {
  // a commit-list line (global.md: short hash and message) keeps its message in English, so it is dropped first
  return text.replace(/```[\s\S]*?```/g, '').replace(/^\s*(?:[-*]\s*)?`?[0-9a-f]{7,40}`?\s.*$/gm, '')
    .replace(/`[^`\n]*`/g, '').replace(/https?:\/\/\S+/g, '')
    .replace(/\]\([^)]*\)/g, ']').replace(/^[ \t]*\|.*$/gm, '') // a link's target and a table row are paths and labels, not prose
    // shortcut: a table row is dropped whole, English prose in a cell included; judge cells instead if a real English table reply slips through.
    .split(/\n\s*\n/).find((p) => {
      const words = (p.match(/[A-Za-z]{2,}/g) || []).length;
      return words >= 8 && (p.match(/\p{Script=Han}/gu) || []).length < words;
    });
}
// A block this check sent: what follows it is checked afresh, so a note it already sent back is not sent back again.
const fedBack = (e) => e.type === 'user' && e.isMeta && /^Stop hook feedback:/.test(typeof e.message?.content === 'string' ? e.message.content : e.message?.content?.[0]?.text ?? '');
// The agent's text this turn: its assistant entries after the owner's last prompt (a tool result is not one) or this check's last block.
// Returns { texts, final }: final is the last record with text, all its blocks, the reply the owner reads.
function turnTexts(transcript) {
  const main = transcripts.tail(transcript).filter((e) => !e.isSidechain);
  const blocks = main.slice(main.findLastIndex((e) => transcripts.startsTurn(e) || fedBack(e)) + 1)
    .map((e) => (e.type === 'assistant' && Array.isArray(e.message?.content) ? e.message.content.filter((b) => b?.type === 'text').map((b) => b.text) : []));
  return { texts: blocks.flatMap((b) => [...b].reverse()), final: blocks.filter((b) => b.length).at(-1)?.join('\n\n') }; // one record's blocks last first, as this always read them
}
// The JSON that blocks the stop, or '' to let it end. Silent when anything cannot be read: a wrong block costs a turn.
function stopNote(hook) {
  if (hook.stop_hook_active || hook.agent_id) return ''; // already sent back once: never loop
  let texts = [], final;
  try { if (hook.transcript_path) ({ texts, final } = turnTexts(hook.transcript_path)); } catch {}
  if (typeof hook.last_assistant_message === 'string') { // the transcript may lag behind the hook
    final = hook.last_assistant_message;
    texts.push(final);
  }
  const inReply = final !== undefined && english(final);
  const p = inReply || texts.map(english).find(Boolean); // quote the reply when it is the one to re-send
  if (!p) return '';
  const quote = p.trim().replace(/\s+/g, ' ').slice(0, 80);
  const keep = 'code, commit messages and glossary terms stay in their original language.';
  return JSON.stringify({ decision: 'block', reason: inReply
    ? `Language: this turn's reply has a paragraph in English ("${quote}…"). Per global.md, re-send your reply to the owner in Traditional Chinese (繁體中文); ${keep}`
    : `Language: a progress note between tool calls was in English ("${quote}…"). Your final reply is fine: do not re-send it. ` +
      `Per global.md, write that note again as one line in Traditional Chinese (繁體中文), and write later notes in it; ${keep}` });
}

module.exports = { stopNote };
