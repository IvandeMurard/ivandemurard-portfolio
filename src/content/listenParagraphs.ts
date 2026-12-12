import type { ListenSummary } from "./listenSummaries";

/**
 * Display only: where the transcript on the page breaks a summary that has no blank lines of its own. Each entry is the
 * first words of a sentence that opens a new paragraph. The text, its hash, the audio, the mirrors and MCP stay word for
 * word the same; only the page breaks the text there. Kept out of listenSummaries.ts, which the MCP bundle imports.
 */
export const LISTEN_PARAGRAPH_STARTS: Record<string, string[]> = {
  rose: [
    "I started as a funnel",
    "To do that, I know the page",
    "Oh, and this recording is new",
    "What comes next is still",
    "One more thing:",
  ],
};

/**
 * The paragraphs of the transcript on the page: the text's own blank lines, or, for a text without them, a break before
 * each listed start. Joined with spaces they give the text back, word for word.
 */
export const displayParagraphs = (slug: string, summary: ListenSummary): string[] => {
  const own = summary.text.split(/\n{2,}/);
  const starts = LISTEN_PARAGRAPH_STARTS[slug];
  if (own.length > 1 || !starts?.length) return own;
  const out: string[] = [];
  let rest = summary.text;
  for (const start of starts) {
    const at = rest.indexOf(` ${start}`);
    if (at < 0) continue;
    out.push(rest.slice(0, at).trim());
    rest = rest.slice(at + 1);
  }
  out.push(rest.trim());
  return out;
};
