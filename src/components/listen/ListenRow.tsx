import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import { Fragment, useEffect, useRef } from "react";
import { LISTEN_SECTION_HEADING, formatClockLength, listenSummaryBySlug, listenSummaryNotice } from "@/content/listenSummaries";
import { displayParagraphs } from "@/content/listenParagraphs";
import { ROSE_STATUS } from "@/content/roseStatus";
import { formatClock, splitWords } from "@/components/rose/listen/listenAlign";
import { useListenOptional, useListenPosition } from "./ListenProvider";
import { summaryRequest, useSummaryBars, useSummaryTimings } from "./summaryRequest";


/** One bar in three of the full waveform, 2 px each: the row's own small waveform. */
const miniBars = (bars: number[]): number[] => bars.filter((_, i) => i % 3 === 0);

/**
 * The Listen row, under the title of a page that has a recorded summary: one line, 64 px, folded. A round play button,
 * "Listen, read by Rose", a small waveform that fills while it plays, the length (or "0:23 / 1:14" while reading).
 * "Transcript" opens the text under the row; it is a plain <details>, so it opens without JavaScript, where the audio
 * file is linked too. Open, the transcript follows the voice: the paragraph being read stays in full ink, the others soften,
 * and each paragraph starts the voice from its first word (its time in the margin is the keyboard way in). Every word comes from src/content/listenSummaries.ts, the same source as the dock, the Markdown
 * mirrors, llms-full.txt and MCP.
 */
export const ListenRow = ({ slug, className = "", compact = false }: { slug: string; className?: string; compact?: boolean }) => {
  const summary = listenSummaryBySlug(slug);
  const L = useListenOptional();
  const position = useListenPosition();
  const fileBars = useSummaryBars(slug);
  const timings = useSummaryTimings(slug);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const pendingSeek = useRef<number | null>(null);
  // A jump asked before the take is loaded waits for it, then lands once the reading is ready.
  const mineReady = L?.current?.id === `summary:${slug}` && L?.phase === "ready";
  useEffect(() => {
    if (!mineReady || pendingSeek.current === null) return;
    const ms = pendingSeek.current;
    pendingSeek.current = null;
    L!.seek(ms);
  }, [mineReady, L]);
  if (!summary) return null;

  const id = `summary:${slug}`;
  const mine = L?.current?.id === id && L.phase !== "idle";
  const playing = mine && L!.playing;
  const bars = mine && L!.bars ? L!.bars : fileBars;
  const small = bars ? miniBars(bars) : null;
  const duration = mine && L!.phase === "ready" ? L!.durationMs : summary.durationMs;
  const fraction = mine && duration ? Math.min(1, position / duration) : 0;
  const canPlay = !!L && ROSE_STATUS !== "paused";
  const label = summary.inRoseVoice ? "Listen, in Rose's voice" : "Listen, read by Rose";
  const paragraphs = displayParagraphs(slug, summary);
  // First word of each paragraph, counted the way the timings are (one per whitespace-separated word).
  const firstWords = paragraphs.reduce<number[]>((acc, _p, i) => [...acc, i === 0 ? 0 : acc[i - 1] + splitWords(paragraphs[i - 1]).length], []);
  const wordCount = firstWords.length ? firstWords[firstWords.length - 1] + splitWords(paragraphs[paragraphs.length - 1]).length : 0;
  const seekable = canPlay && !!timings && timings.length === wordCount;
  const reading = mine && L!.phase === "ready" && !L!.ended && (playing || position > 0);
  const activeWord = reading ? L!.activeAt(position)[0] : -1;
  const activeParagraph = activeWord < 0 ? -1 : firstWords.reduce((found, first, i) => (activeWord >= first ? i : found), -1);

  const onPlay = () => {
    if (!L) return;
    if (mine) L.toggle();
    else L.start(summaryRequest(slug, "row"));
  };

  /** Play from the first word of paragraph i. */
  const playFrom = (i: number) => {
    if (!L || !seekable) return;
    const ms = timings![firstWords[i]].s;
    if (!mine || L.phase !== "ready") {
      pendingSeek.current = ms > 0 ? ms : null;
      L.start(summaryRequest(slug, "row"));
      return;
    }
    if (L.ended) { L.replay(); L.seek(ms); return; }
    L.seek(ms);
    if (!playing) L.toggle();
  };

  const hide = () => {
    const d = detailsRef.current;
    if (!d) return;
    d.open = false;
    d.querySelector("summary")?.focus();
  };

  return (
    <section aria-label={LISTEN_SECTION_HEADING} data-listen-summary={slug} data-compact={compact ? "true" : undefined}
      className={cn(compact && "flex flex-wrap items-center gap-x-1 has-[details[open]]:basis-full", className)}>
      <div
        data-listen-row
        data-state={!mine ? "rest" : L!.ended ? "ended" : playing ? "playing" : "paused"}
        className={cn(
          "flex items-center gap-3 rounded-full border border-[var(--listen-line)] bg-[var(--listen-row)] text-[color:var(--listen-ink)]",
          compact ? cn("h-[46px] pr-4", canPlay ? "pl-px" : "pl-4") : "h-16 py-2 pl-2.5 pr-5",
        )}
      >
        {canPlay ? (
          <button
            type="button"
            onClick={onPlay}
            aria-label={mine && L!.ended ? "Replay the summary" : playing ? "Pause the summary" : "Play the summary"}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--listen-ink)] text-[color:var(--listen-surface)] hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--listen-kicker)] focus-visible:ring-offset-2"
          >
            <Icon name={mine && L!.ended ? "replay" : playing ? "pause" : "play_arrow"} className="text-[26px]" />
          </button>
        ) : null}
        <p className="min-w-0 shrink text-[15px] font-medium leading-tight">{label}</p>
        <span aria-hidden="true" data-listen-mini-wave className={compact ? "hidden" : "hidden h-6 min-w-0 flex-1 items-center justify-between gap-[3px] sm:flex"}>
          {small ? small.map((v, i) => (
            <span
              key={i}
              style={{ width: 2, height: `${Math.round(5 + v * 19)}px`, background: i / small.length < fraction ? "var(--listen-played)" : "var(--listen-unplayed)" }}
              className="shrink-0 rounded-full"
            />
          )) : (
            <span className="relative block h-[2px] w-full rounded-full" style={{ background: "var(--listen-unplayed)" }}>
              <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${fraction * 100}%`, background: "var(--listen-played)" }} />
            </span>
          )}
        </span>
        <span className="ml-auto shrink-0 text-meta tabular-nums text-[color:var(--listen-soft)] sm:ml-0" data-listen-length>
          {mine && L!.phase === "ready" && !L!.ended ? `${formatClock(position)} / ${formatClock(duration)}` : formatClockLength(summary.durationMs)}
        </span>
      </div>
      <details ref={detailsRef} className={compact ? "group open:basis-full" : "group mt-2"}>
        <summary className={cn("inline-flex min-h-11 cursor-pointer items-center rounded-sm px-1 text-meta focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--listen-kicker)] [&::-webkit-details-marker]:hidden",
          // Compact, it sits on the case opening's deep panel, whose ink tokens are re-scoped light.
          compact ? "text-on-surface-variant hover:text-on-surface" : "text-[color:var(--listen-soft)] hover:text-[color:var(--listen-ink)]")}>
          Transcript <span aria-hidden="true" className="ml-1 transition-transform group-open:rotate-180 motion-reduce:transition-none">▾</span>
        </summary>
        <div className="mt-1 max-w-[42rem] rounded-2xl border border-[var(--listen-line)] bg-[var(--listen-row)] px-5 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-mono text-kicker font-medium uppercase tracking-[0.12em] text-[color:var(--listen-kicker)]">{LISTEN_SECTION_HEADING}</h2>
              <p className="mt-1 text-meta text-[color:var(--listen-soft)]" data-listen-notice>{listenSummaryNotice(summary)}</p>
            </div>
            <button type="button" onClick={hide} data-listen-hide aria-label="Hide the transcript"
              className="-mr-2 -mt-1.5 inline-flex min-h-8 shrink-0 items-center gap-0.5 rounded-full px-2 text-meta text-[color:var(--listen-soft)] hover:text-[color:var(--listen-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--listen-kicker)]">
              Hide <Icon name="expand_less" className="text-[18px]" />
            </button>
          </div>
          <div className="mt-4 space-y-2" data-listen-text data-reading={reading ? "true" : undefined}>
            {paragraphs.map((p, i) => {
              const active = i === activeParagraph;
              // A space between paragraphs keeps the page's plain text (copy, the mirror check) a sentence apart.
              return (
                <Fragment key={p}>{i > 0 ? " " : null}<div className={seekable ? "grid grid-cols-[2.75rem_1fr] items-baseline gap-x-2" : undefined} data-listen-paragraph={i} data-active={active ? "true" : undefined}>
                  {seekable ? (
                    <button type="button" onClick={() => playFrom(i)} aria-label={`Play from ${formatClock(timings![firstWords[i]].s)}`}
                      className={cn("min-h-6 justify-self-start rounded-sm font-mono text-meta tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--listen-kicker)]",
                        active ? "text-[color:var(--listen-kicker)]" : "text-[color:var(--listen-soft)] hover:text-[color:var(--listen-ink)]")}>
                      {formatClock(timings![firstWords[i]].s)}
                    </button>
                  ) : null}
                  <p
                    onClick={seekable ? () => { if (!window.getSelection()?.toString()) playFrom(i); } : undefined}
                    className={cn("-mx-2 rounded-md px-2 py-1 font-label text-[15px] leading-relaxed transition-[color,background-color,box-shadow,opacity] duration-300 motion-reduce:transition-none",
                      seekable && "cursor-pointer",
                      // While the voice reads: the paragraph being read is lit and marked at its edge, the others step back.
                      reading && active && "bg-[color-mix(in_srgb,var(--listen-kicker)_14%,transparent)] shadow-[inset_2px_0_0_var(--listen-kicker)]",
                      reading && !active ? "text-[color:var(--listen-soft)] opacity-70" : "text-[color:var(--listen-ink)]")}
                  >
                    {p}
                  </p>
                </div></Fragment>
              );
            })}
          </div>
          <p className="mt-4 text-meta">
            <a href={`/listen/${slug}.mp3`} className="text-[color:var(--listen-kicker)] underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--listen-kicker)]">Audio file (mp3)</a>
          </p>
        </div>
      </details>
    </section>
  );
};

export default ListenRow;
