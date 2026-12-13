import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { cn } from "@/lib/utils";
import { CompassRose } from "@/components/rose/CompassRose";
import { ListenTocLine } from "@/components/listen/ListenTocLine";

/**
 * Reading furniture shared by the long case studies (Rose, Aetherix): the reading thread in the left
 * margin, the "On this page" rail with its compass and the status legend, and the one-line mobile bar.
 * Extracted from the Rose case study; the Rose page keeps its own copper tone, other pages pass theirs.
 */

export const LABEL = "font-label text-xs";
export const KICKER = "font-label text-kicker uppercase tracking-[0.18em] text-secondary";

/** Runs `work` at most once per frame on scroll and resize. */
export const useFrameScroll = (work: () => void) => {
  useEffect(() => {
    let raf = 0;
    const on = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; work(); }); };
    work();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, [work]);
};

/** Reading thread, left margin. Owns its scroll state so the page does not re-render with it. */
export const ReadingThread = ({ rootRef, reduced, tone = "bg-rose-copper" }: { rootRef: RefObject<HTMLElement>; reduced: boolean; tone?: string }) => {
  const [progress, setProgress] = useState(0);
  const measure = useCallback(() => {
    const r = rootRef.current?.getBoundingClientRect();
    if (!r) return;
    const total = r.height - window.innerHeight;
    setProgress(total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1);
  }, [rootRef]);
  useFrameScroll(measure);
  return (
    <div aria-hidden="true" className="pointer-events-none fixed bottom-0 left-2 top-0 z-20 w-px bg-outline-variant md:left-4">
      <div className={cn("h-full w-px origin-top", tone)} style={{ transform: `scaleY(${progress})`, transition: reduced ? "none" : "transform 120ms linear" }} />
    </div>
  );
};

/** Active chapter: the last one whose top crossed 40% of the viewport; none before the first. */
export const useActiveChapter = (root: RefObject<HTMLElement>) => {
  const [active, setActive] = useState(-1);
  const measure = useCallback(() => {
    let next = -1;
    root.current?.querySelectorAll<HTMLElement>("[data-ch]").forEach((c) => { if (c.getBoundingClientRect().top <= window.innerHeight * 0.4) next = Number(c.dataset.ch); });
    setActive(next);
  }, [root]);
  useFrameScroll(measure);
  return active;
};

export type RailChapter = { id: string; toc: string };

const TocList = ({ chapters, active, onPick, dense = false }: { chapters: readonly RailChapter[]; active: number; onPick?: () => void; dense?: boolean }) => (
  <ol className={cn("list-none p-0", dense ? "space-y-0" : "space-y-1")}>
    {chapters.map((c, i) => (
      <li key={c.id}>
        <a href={`#${c.id}`} onClick={onPick} aria-current={i === active ? "location" : undefined}
          className={cn("block border-l-2 pl-3 font-label text-xs", dense ? "py-[3px]" : "py-1", "transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary",
            i === active ? "border-secondary text-primary" : "border-transparent text-on-surface-variant hover:text-primary")}>
          {c.toc}
        </a>
      </li>
    ))}
  </ol>
);

/** One status of the legend: its mark and what it means. */
export type LegendEntry = readonly [Mark, string];

/**
 * The status legend, as a key: each mark with its meaning under it. It lives in the rail under the chapters (and in the
 * phone's "On this page" list), not as a block between the opening and chapter 00 (Ivan, 12 Dec 2026).
 */
export const LegendKey = ({ legend, className }: { legend: readonly LegendEntry[]; className?: string }) => (
  <section aria-label="How to read this case study" data-legend-key className={cn("border-t border-outline-variant/60 pt-5", className)}>
    <p className={cn(LABEL, "text-on-surface-variant")}>How to read this case study</p>
    <dl className="mt-3 space-y-3">
      {legend.map(([term, def]) => (
        <div key={term}>
          <dt className={cn(LABEL, LEGEND_TONE[term])}><span aria-hidden="true">{MARK_GLYPH[term]} </span>{term}</dt>
          <dd className="mt-0.5 font-body text-[13px] leading-snug text-on-surface-variant">{def}</dd>
        </div>
      ))}
    </dl>
  </section>
);

/** Desktop rail: a small compass beside "On this page" turns with the active chapter; the legend sits under the list. */
export const ChapterRail = ({ chapters, active, reduced, listenSlug, legend, className }: { chapters: readonly RailChapter[]; active: number; reduced: boolean; listenSlug?: string; legend?: readonly LegendEntry[]; className?: string }) => {
  const needleTurn = Math.max(0, active) * (300 / Math.max(1, chapters.length - 1));
  return (
    // Held in the window, it scrolls on its own when the list and the legend are taller than the window (a laptop).
    <aside className={cn("hidden self-start lg:sticky lg:top-28 lg:block rail-scroll lg:max-h-[calc(100svh-8rem)] lg:overflow-y-auto lg:pb-4 lg:pl-1", className)}>
      <p className={cn("flex items-center gap-2.5", LABEL, "text-on-surface-variant")}>
        <CompassRose heading={needleTurn} reduced={reduced} className="h-8 w-8 shrink-0 text-secondary" />
        On this page
      </p>
      {listenSlug ? <ListenTocLine slug={listenSlug} className="mt-3 -mb-1" /> : null}
      <nav aria-label="On this page" className="mt-3"><TocList chapters={chapters} active={active} dense /></nav>
      {legend ? <LegendKey legend={legend} className="mt-6" /> : null}
    </aside>
  );
};

/** Mobile: one-line sticky bar that opens the same list. */
export const ChapterBar = ({ chapters, active, legend }: { chapters: readonly RailChapter[]; active: number; legend?: readonly LegendEntry[] }) => {
  const details = useRef<HTMLDetailsElement>(null);
  const current = chapters[active];
  return (
    <details ref={details} className="sticky top-[76px] z-30 border-b border-outline-variant bg-surface/95 px-6 py-3 backdrop-blur-sm lg:hidden">
      <summary className="cursor-pointer list-none font-label text-xs text-primary [&::-webkit-details-marker]:hidden">
        {current ? `${current.toc} · ` : ""}On this page <span aria-hidden="true">▾</span>
      </summary>
      <div className="max-h-[60svh] overflow-y-auto">
        <nav aria-label="On this page" className="mt-3"><TocList chapters={chapters} active={active} onPick={() => details.current?.removeAttribute("open")} /></nav>
        {legend ? <LegendKey legend={legend} className="mt-4 pb-1" /> : null}
      </div>
    </details>
  );
};

export type Mark = "Built" | "Validation" | "Design";
export const MARK_GLYPH: Record<Mark, string> = { Built: "●", Validation: "◐", Design: "○" };
export const LEGEND_TONE: Record<Mark, string> = { Built: "text-secondary", Validation: "text-primary", Design: "text-on-surface-variant" };
