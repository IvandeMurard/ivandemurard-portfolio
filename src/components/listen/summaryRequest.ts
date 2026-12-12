import { useEffect, useState } from "react";
import { listenSummaryBySlug } from "@/content/listenSummaries";
import { loadSummaryAudio } from "@/components/rose/listen/listenClient";
import type { ListenWord } from "@/components/rose/listen/listenAlign";
import type { ListenEntry } from "@/components/rose/roseEvents";
import type { ListenRequest } from "./ListenProvider";

/** The title of the page the reader is on, without the site suffix: what the lock screen and the mini-player show. */
export const pageTitle = (): string =>
  (typeof document === "undefined" ? "" : document.title).replace(/\s*[·|]\s*Ivan de Murard.*$/i, "").trim() || "Ivan de Murard";

/** What the provider needs to read the recorded summary `slug`. Throws on an unknown slug: callers check `listenSummaryBySlug` first. */
export const summaryRequest = (slug: string, entry: ListenEntry, opts: { title?: string; openPlayer?: boolean } = {}): ListenRequest => {
  const s = listenSummaryBySlug(slug);
  if (!s) throw new Error(`No Listen summary for ${slug}`);
  return { id: `summary:${slug}`, kind: "summary", title: opts.title ?? pageTitle(), entry, load: () => loadSummaryAudio(slug), fallbackText: s.text, openPlayer: opts.openPlayer };
};

type SummaryTake = { bars: number[] | null; words: ListenWord[] | null };
const takeCache = new Map<string, Promise<SummaryTake>>();
/** The recorded take of a summary, fetched once per page load: its bars and its word timings. */
const useSummaryTake = (slug: string): SummaryTake | null => {
  const [take, setTake] = useState<SummaryTake | null>(null);
  useEffect(() => {
    let dead = false;
    if (!takeCache.has(slug)) {
      takeCache.set(slug, loadSummaryAudio(slug).then((d) => ({ bars: d.bars ?? null, words: d.words })).catch(() => ({ bars: null, words: null })));
    }
    void takeCache.get(slug)!.then((t) => { if (!dead) setTake(t); });
    return () => { dead = true; };
  }, [slug]);
  return take;
};

/** The 72 bars of a recorded summary, for a row that is not playing. null until loaded, and when the take has none. */
export const useSummaryBars = (slug: string): number[] | null => useSummaryTake(slug)?.bars ?? null;

/** The word timings of a recorded summary, one per word of its text: where "play from here" starts. null until loaded or without a take. */
export const useSummaryTimings = (slug: string): ListenWord[] | null => useSummaryTake(slug)?.words ?? null;
