import type { ReactNode } from "react";
import { TransitionLink as Link } from "@/hooks/useViewTransition";
import { Reveal } from "@/components/Reveal";
import { CONTACT, SOCIAL_LINKS } from "@/content/site";
import { useTrackClick } from "@/hooks/useTrackClick";
import { ExternalMark } from "@/components/ui/ExternalMark";
import { AskAiMenu } from "@/components/AskAiMenu";
import { Blend } from "@/components/layout/Blend";
import { FeedbackLink } from "@/components/feedback/FeedbackDialog";
import type { FeedbackPrompt } from "@/content/feedback";
import { cn } from "@/lib/utils";

/**
 * The one Contact block, closing every page but /contact and /privacy. It is a navy panel, the same as the homepage's
 * opening (.case-opening-home), set on the ground of the page above it, so no passage into the navy is needed; the
 * light footer follows it (Ivan, 14 Dec 2026). Its text sits on the site's grid, the one of the logo (40 px, 24 px on
 * a phone): the panel reaches 24 px (16 px) past it on each side. Copy lives in src/content/site.ts.
 * - variant "full": the homepage's "04 · Contact".
 * - variant "light" (default): the same words and actions, smaller and in less height.
 * blendFrom: the ground the panel sits on, the page's last one; a short passage then leads to the footer's stone.
 * blendHeight: that passage's height.
 * feedback: the question the "Send feedback" dialog asks on this page.
 */
export const ContactBlock = ({
  number,
  after,
  blendFrom = "surface",
  blendHeight,
  feedback = "general",
  variant = "light",
}: {
  number?: string;
  after?: ReactNode;
  blendFrom?: string;
  blendHeight?: number;
  feedback?: FeedbackPrompt;
  variant?: "full" | "light";
}) => {
  const track = useTrackClick();
  const full = variant === "full";
  return (
    <>
    <div data-contact-ground={blendFrom} className={full ? "pt-4 pb-10 md:pb-12" : "pt-4 pb-8 md:pb-10"} style={{ backgroundColor: `hsl(var(--${blendFrom}))` }}>
    <div className="mx-auto max-w-screen-2xl px-2 md:px-4">
    <section id="contact" aria-labelledby="contact-h" data-variant={variant} className="case-opening case-opening-home scroll-mt-24 rounded-[1.5rem] md:rounded-[2rem]">
      <Reveal className={cn("px-4 md:px-6", full ? "pt-12 pb-14 md:pt-16 md:pb-16" : "pt-10 pb-10 md:pt-12 md:pb-12")}>
        <p className={cn("font-mono uppercase tracking-[0.12em] text-kicker text-secondary", full ? "mb-8" : "mb-5")} data-reveal-child>{number ? `${number} · ${CONTACT.kicker}` : CONTACT.kicker}</p>
        <h2 id="contact-h" className={cn("font-headline font-normal text-heading tracking-[-0.02em]", full ? "text-[clamp(32px,4.2vw,60px)] leading-[1.06] max-w-[920px]" : "text-[clamp(26px,3vw,40px)] leading-[1.1] max-w-3xl")} data-reveal-child>
          {CONTACT.heading}
        </h2>
        <p className={cn("leading-relaxed text-on-surface max-w-2xl", full ? "mt-6 text-[19px] md:text-[21px]" : "mt-3 text-[16px] md:text-[17px]")} data-reveal-child>
          {CONTACT.subline}
        </p>
        <div className={cn("flex flex-wrap items-center", full ? "mt-10 gap-8" : "mt-7 gap-x-7 gap-y-5")} data-reveal-child>
          <a href={SOCIAL_LINKS.schedule} target="_blank" rel="noopener noreferrer"
            onClick={() => track({ label: "Book a call", href: SOCIAL_LINKS.schedule, kind: "contact" })}
            className={cn("bg-primary text-on-primary rounded-xl font-medium tracking-wide hover:bg-secondary hover:text-on-secondary transition-colors", full ? "px-8 py-4" : "px-6 py-3")}>
            <ExternalMark>{CONTACT.buttons.book}</ExternalMark>
          </a>
          <a href={SOCIAL_LINKS.email} className={cn("font-headline text-primary border-b border-primary/40 pb-0.5 hover:border-primary transition-colors", full ? "text-[22px]" : "text-[19px]")}>
            {CONTACT.buttons.email}
          </a>
          <AskAiMenu prompt={CONTACT.aiPrompt} label={CONTACT.buttons.askAi}
            triggerClassName="text-primary border-b border-primary/40 pb-0.5 hover:border-primary transition-colors" />
        </div>
        <p className={cn("font-mono text-meta text-on-surface-variant flex flex-wrap items-center gap-x-3 gap-y-2", full ? "mt-10" : "mt-7")} data-reveal-child>
          <Link to="/contact" className="text-primary border-b border-primary/40 hover:border-primary">{CONTACT.allWays} →</Link>
          <FeedbackLink prompt={feedback} className="text-on-surface-variant border-b border-outline-variant hover:text-primary hover:border-primary transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-secondary rounded-sm" />
        </p>
        {/* A line only some pages add under the shared block (the Field Notes index). */}
        {after && <p className="mt-7 text-[15px] text-on-surface-variant" data-reveal-child>{after}</p>}
      </Reveal>
    </section>
    </div>
    </div>
    {blendFrom !== "surface-stone" && <Blend from={blendFrom} to="surface-stone" height={blendHeight ?? 64} />}
    </>
  );
};
