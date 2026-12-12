/**
 * The conversation as Markdown, for "Copy conversation" and "Download as Markdown". Built in the browser from what the
 * dock shows: nothing new is stored or sent. Links to the site become absolute so they work outside it.
 */
export type TranscriptTurn = { role: "user" | "assistant"; text: string };

/** "12 Dec 2026", the date format of the site. */
export const transcriptDate = (d: Date): string =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }).replace("Sept", "Sep");

/** Site-relative Markdown links and link definitions become absolute: [x](/aetherix#where-it-stands) → [x](https://site/aetherix#where-it-stands). */
export const absoluteLinks = (text: string, origin: string): string =>
  text
    .replace(/\]\((\/(?!\/)[^)\s]*)\)/g, (_, path: string) => `](${origin}${path})`)
    .replace(/^(\[[^\]]+\]:\s*)(\/(?!\/)\S*)/gm, (_, label: string, path: string) => `${label}${origin}${path}`);

export const roseTranscript = ({ turns, origin, path, date }: { turns: TranscriptTurn[]; origin: string; path: string; date: Date }): string => {
  const body = turns
    .filter((t) => t.text.trim())
    .map((t) => `**${t.role === "user" ? "You" : "Rose"}**\n\n${absoluteLinks(t.text.trim(), origin)}`)
    .join("\n\n");
  // The file travels without the site: it carries the AI notice of /privacy with it.
  return `# Conversation with Rose\n\nRose, Ivan's contextual agent · ${origin}${path} · ${transcriptDate(date)}\n\nRose's answers are written by an AI model: ${origin}/privacy\n\n---\n\n${body}\n`;
};

/** "rose-conversation-2026-12-12.md", the local date. */
export const transcriptFileName = (d: Date): string => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `rose-conversation-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.md`;
};
