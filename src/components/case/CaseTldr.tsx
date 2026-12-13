import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import type { TldrCard } from "@/content/caseTldr";

const ICON: Record<string, string> = {
  "The problem": "help", "The bet": "lightbulb", Today: "radio_button_checked", "Still open": "pending", "Looking back": "history",
};

/**
 * A case study's TL;DR under its hero: a gold pill and four cards, the last one tinted. On a phone the cards swipe
 * sideways, the next one peeking; from sm up they sit in a 2×2 grid. The same pattern as the Aetherix opening, on the
 * page's own ground.
 */
export const CaseTldr = ({ id, cards, className }: { id: string; cards: readonly TldrCard[]; className?: string }) => (
  <section aria-labelledby={id} className={cn("px-6 md:px-12", className)}>
    <div className="mx-auto max-w-screen-2xl">
      <h2 id={id} className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 font-label text-[13px] font-semibold uppercase tracking-[0.16em] text-on-secondary">
          <Icon name="bolt" className="text-[16px] leading-none" />TL;DR
        </span>
        <span aria-hidden="true" className="h-px flex-1 bg-outline-variant/60" />
      </h2>
      <dl className="tldr-swipe -mx-6 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-4">
        {cards.map(([title, text], i) => (
          <div key={title} className={cn(
            "w-[84%] shrink-0 snap-start rounded-2xl border px-4 py-3.5 sm:w-auto",
            i === cards.length - 1 ? "border-secondary/60 bg-secondary/[0.07]" : "border-outline-variant/50 bg-surface-container-lowest/80",
          )}>
            <dt className="flex items-center gap-2 font-body text-[14px] font-medium text-secondary">
              <span aria-hidden="true" className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-secondary/10"><Icon name={ICON[title] ?? "info"} className="text-[18px] leading-none" /></span>
              {title}
            </dt>
            <dd className="mt-1.5 font-body text-[14px] leading-snug text-on-surface">{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);
