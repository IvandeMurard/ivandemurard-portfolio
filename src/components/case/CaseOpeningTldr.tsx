import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import type { RosePrompt } from "@/content/rosePrompts";
import { ListenRow } from "@/components/listen/ListenRow";

const ICON: Record<string, string> = {
  "The problem": "help", "The bet": "lightbulb", "Six decisions": "alt_route", Today: "radio_button_checked", "Still open": "pending",
};

/** Sends a question to the Rose dock, which opens and asks it (the same event as an in-page "Ask Rose" link). */
export const askRose = (message: string) => window.dispatchEvent(new CustomEvent("rose:ask", { detail: { text: message } }));

/**
 * The TL;DR inside a case opening (the deep panel, `.case-opening`): a gold pill, then four cards, the last one tinted.
 * A phone swipes the cards sideways, the next one peeking; from sm up they sit in a 2×2 grid, and `wide` lays them in
 * one row from xl up, for an opening with nothing beside it. Each card may carry one question for Rose
 * (`asks`, keyed by the card's title): an icon button in its corner on a computer, the question itself at its foot on a phone.
 * A page with a recorded summary passes `listen` (its slug): the Listen row then sits beside the pill, compact, with
 * its transcript, instead of under the opening (Ivan's choice, 12 Dec 2026; only /rose has one among the case studies).
 */
export const CaseOpeningTldr = ({ id, cards, asks, listen, wide = false, className }: {
  id: string;
  listen?: string;
  cards: readonly (readonly [string, string])[];
  asks?: Record<string, RosePrompt>;
  wide?: boolean;
  className?: string;
}) => (
  <section aria-labelledby={id} className={cn("mt-1", className)}>
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <h2 id={id} className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 font-label text-[13px] font-semibold uppercase tracking-[0.16em] text-on-secondary">
        <Icon name="bolt" className="text-[16px] leading-none" />TL;DR
      </h2>
      <span aria-hidden="true" className={cn("h-px flex-1 bg-outline-variant/40", listen && "hidden sm:block")} />
      {listen ? <ListenRow slug={listen} compact className="basis-full sm:basis-auto" /> : null}
    </div>
    <dl className={cn("tldr-swipe -mx-6 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 laptop:mt-2.5 laptop:gap-2.5", wide && "xl:grid-cols-4")}>
      {cards.map(([t, d], i) => {
        const ask = asks?.[t];
        return (
          <div key={t} className={cn("flex w-[84%] shrink-0 snap-start flex-col rounded-2xl border px-4 py-3.5 sm:w-auto laptop:py-2.5", i === cards.length - 1 ? "border-secondary/70 bg-secondary/[0.12]" : "border-white/10 bg-white/[0.06]")}>
            <dt className="flex items-center gap-2 font-body text-[14px] font-medium text-secondary">
              <span aria-hidden="true" className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-secondary/15"><Icon name={ICON[t] ?? "info"} className="text-[18px] leading-none" /></span>
              <span className="flex-1">{t}</span>
              {ask ? (
                // On a computer, an icon button in the card's corner, tinted so it reads as one (Ivan, 12 Dec 2026); its
                // question shows as a tooltip and as its name.
                <button type="button" onClick={() => askRose(ask.message)} aria-label={`Ask Rose: ${ask.label}`} title={ask.label}
                  data-tldr-ask
                  className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-secondary/50 bg-secondary/20 text-secondary transition-colors hover:border-secondary hover:bg-secondary/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary sm:inline-flex">
                  <Icon name="forum" className="text-[18px] leading-none" />
                </button>
              ) : null}
            </dt>
            <dd className="mt-1.5 flex flex-1 flex-col font-body text-[14px] leading-snug text-on-surface">
              {d}
              {ask ? (
                // On a phone, the question itself, at the foot of the card: a thumb finds it.
                <button type="button" onClick={() => askRose(ask.message)}
                  className="mt-auto inline-flex min-h-11 items-center gap-2 self-start pt-3 text-left text-[14px] text-secondary sm:hidden">
                  <span aria-hidden="true" className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-secondary/50 bg-secondary/20">
                    <Icon name="forum" className="text-[16px] leading-none" />
                  </span><span className="underline decoration-secondary/50 underline-offset-4">{ask.label}</span>
                </button>
              ) : null}
            </dd>
          </div>
        );
      })}
    </dl>
  </section>
);
