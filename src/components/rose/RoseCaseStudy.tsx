import { Fragment, memo, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { registerRail } from "@/lib/railRegistry";
import { ChapterBar, ChapterRail, KICKER, LABEL, LEGEND_TONE, MARK_GLYPH, ReadingThread, useActiveChapter } from "@/components/case/reading";
import { RoseMark } from "@/components/rose/RoseKinetic";
import { SOCIAL_LINKS } from "@/content/site";
import { ContactBlock } from "@/components/case/ContactBlock";
import { AnswerFormats, HeroDock, TestLoop } from "@/components/rose/RoseDemos";
import { HowRoseWorks } from "@/components/rose/HowRoseWorks";
import { ExternalMark } from "@/components/ui/ExternalMark";
import { CaseOpeningTldr } from "@/components/case/CaseOpeningTldr";
import { ListenRow } from "@/components/listen/ListenRow";
import { CARD_PROMPTS } from "@/content/rosePrompts";

/**
 * Rose case study, single page (docs/rose-case-study.md §6). Only §6.0
 * Page-wide is built here: continuous background, copper reading thread,
 * table of contents, honesty legend and chapter transitions. Chapter bodies
 * are slots (kicker + heading + transition) until their own section is built.
 * All copy is verbatim from docs/rose-case-study-copy-v2.md.
 */

type Chapter = { id: string; toc: string; kicker: string; heading: string };

export const ROSE_CHAPTERS: Chapter[] = [
  { id: "ch-00", toc: "00 The idea", kicker: "00 · The idea", heading: "A portfolio that can answer questions" },
  { id: "ch-01", toc: "01 Qualify", kicker: "01 · 21 Jul 2026", heading: "Qualify" },
  { id: "ch-02", toc: "02 Listen to the page", kicker: "02 · 7 Aug 2026", heading: "Listen to the page" },
  { id: "ch-03", toc: "03 Know where you are", kicker: "03 · 10 Aug 2026", heading: "Know where you are" },
  { id: "ch-04", toc: "04 One dock", kicker: "04 · 14 Oct 2026", heading: "One dock" },
  { id: "ch-05", toc: "05 Earn trust", kicker: "05 · 24 Oct 2026", heading: "Earn trust" },
  // The sixth decision. The chapters after it keep their ids (ch-06 to ch-10), so every link and anchor that already
  // exists still reaches the same content; only the number they display moves down by one (07 to 11).
  { id: "ch-voice", toc: "06 Read aloud", kicker: "06 · 21 Nov 2026", heading: "Read aloud" },
  { id: "ch-06", toc: "07 Answer formats", kicker: "07 · Answer formats", heading: "Answers that point into the page" },
  { id: "ch-07", toc: "08 Trust", kicker: "08 · Trust", heading: "Trust has two separate contracts." },
  { id: "ch-08", toc: "09 What she got wrong", kicker: "09 · What she got wrong", heading: "Caught in testing" },
  { id: "ch-09", toc: "10 Next steps", kicker: "10 · Next steps", heading: "Next: help readers move across the whole site" },
  { id: "ch-10", toc: "11 FAQ", kicker: "11 · FAQ", heading: "Frequently asked questions" },
];

/** The marker printed after a chapter kicker. */
export const CHAPTER_MARK: Record<string, "Built" | "Validation" | "Design"> = {
  "ch-01": "Built", "ch-02": "Built", "ch-03": "Built", "ch-04": "Built", "ch-05": "Built", "ch-voice": "Built",
  "ch-06": "Design", "ch-07": "Built", "ch-08": "Validation", "ch-09": "Design",
};

/** A qualifier printed after the marker: "Built (pilot)". The marker itself stays one of the three of the legend. */
export const CHAPTER_MARK_QUALIFIER: Record<string, string> = { "ch-voice": "pilot" };

/** Rose's notes come from co-existence.ai's AI cursor. Printed above chapter 01. */
export const NOTES_INTRO = "Rose's notes come from co-existence.ai's AI cursor, an agent that comments on the page it lives on. Yes, they break the fourth wall. Rose knows she's the subject here, and has opinions about it.";

export const LEGEND = [
  ["●", "Built", "Implemented behaviour that can be inspected in the product or repository."],
  ["◐", "Validation", "A bounded test, audit or measurement. It does not prove every visitor outcome."],
  ["○", "Design", "A proposed direction or a prototype."],
] as const;
/** The same legend, as the rail's key takes it. */
const ROSE_LEGEND_KEY = LEGEND.map(([, term, def]) => [term, def] as const);

/* §6.1 Hero. Copy verbatim from docs/rose-case-study-copy-v2.md. The demo is in RoseDemos.tsx. */
export const HERO = { label: "Case study · Rose", status: "Live, voice in pilot", headline: ["A portfolio ", "you can question."] } as const;
/** The method note at the end of the chapters; the repository is linked. */
export const LEGEND_NOTE = { before: "Milestones come from ", link: "the repository", after: ": commit dates, archived plans, the original prompt. Readings of the design are mine." } as const;
/** The opening's subtitle, under the title (Ivan, 12 Dec 2026: shortened from the lead that followed the panel). */
export const HERO_LEAD = "How I designed her, the six decisions that changed her, and what I still need to learn.";
/** The page's search description keeps the full sentence, which names Rose. */
export const HERO_SEO_DESCRIPTION = "Rose answers visitors' questions from the site's own pages. This is how I designed her, the six decisions that changed her, and what I still need to learn.";
export const TLDR = [
  ["The problem", "A case study shows the work, but it cannot answer a visitor's own question."],
  ["Six decisions", "Between July and November 2026, I made Rose qualify visitors, then listen to the page, know the section in view, live in one dock, earn trust and read aloud."],
  ["Today", "Rose is live. She answers in text and, in pilot, reads three page summaries aloud. She sends nothing when you book."],
  ["Still open", "Whether an answer that stays faithful to the sources helps each reader understand the work from their own angle."],
] as const;

/* §6.3 Chapters 01 to 05. Copy from docs/rose-case-study-copy-v2.md; vignette and source data from docs/rose-case-study-copy.md (unchanged in v2). */
type VItem =
  | { t: "note"; text: string }
  | { t: "chips"; chips: string[] }
  | { t: "card"; text: string }
  | { t: "q"; text: string }
  | { t: "a"; text: string };
type Vignette = { caption: string; b: string; a: string; mb: string; ma: string; before: VItem[]; after: VItem[] };
/** `result` is the line after the decision and the note: decisions 01 to 05 have one; decision 06 says all of it in the decision. `link` closes a decision with a link to a page of the site. */
type Milestone = { brief: string; tension: string; decision: string; result?: string; tradeoff?: string; source: string; note: string; vignette: Vignette; link?: { before: string; text: string; to: string } };

const FOUR_INTENTS = ["Product expertise", "Technical profile", "Culture fit", "Just exploring"];

/** The pull requests that built decision 06. Kept in one place: the page and the mirror print the same line. */
const VOICE_SOURCE = "pull requests #76, #77 and #78";

export const MILESTONES: Record<string, Milestone> = {
  "ch-01": {
    brief: "Help the visitor decide, in two or three exchanges, whether to book 30 minutes with me.",
    tension: "Four intent chips asked visitors who they were before showing them anything.",
    decision: "Ship a small dock with four intents and a booking card.",
    result: "Rose worked as a qualification funnel with one destination.",
    tradeoff: "A funnel makes bookings easy to count, but it treats every visitor as a lead. On a portfolio, that costs more trust than the bookings are worth.",
    source: "original prompt and config, commit 51245fc",
    note: "My first job was to sort you into four boxes: his idea, and he admits it.",
    vignette: {
      caption: "The site before Rose, and her first dock", b: "Before", a: "July", mb: "every page · before 21 Jul", ma: "every page · 21 Jul",
      before: [{ t: "note", text: "No dock. The case studies are the only way in." }],
      after: [{ t: "chips", chips: FOUR_INTENTS }, { t: "card", text: "the one destination" }],
    },
  },
  "ch-02": {
    brief: "Keep booking reachable.",
    tension: "The same four intents appeared on every page, whatever the visitor was reading.",
    decision: "Replace the fixed intents with three questions written for each page, and keep Book a call as a constant exit.",
    result: "Questions now start from the work the visitor is reading.",
    source: "archived plan, contextual starters, 7 Aug",
    note: "He stopped me asking who you are and had me ask what you were reading.",
    vignette: {
      caption: "Dock starters on /aetherix", b: "July", a: "August", mb: "/aetherix · 21 Jul", ma: "/aetherix · after 7 Aug",
      before: [{ t: "chips", chips: FOUR_INTENTS }],
      after: [{ t: "chips", chips: ["What has actually been built?", "What happens when it’s wrong?", "Book a call"] }],
    },
  },
  "ch-03": {
    brief: "Answer generally about Ivan.",
    tension: "A question about one page deserves an answer about that page.",
    decision: "Pass the current page and intent into Rose’s context.",
    result: "Answers refer to the case study being read.",
    source: "commit b236ff3, page context and intent",
    note: "I know which page you’re on, not who you are: he drew that line.",
    vignette: {
      caption: "What Rose receives with a question", b: "Before", a: "After", mb: "context: none", ma: "context: /aetherix · section in view",
      before: [{ t: "q", text: "What does he measure?" }, { t: "a", text: "An answer about Ivan in general." }],
      after: [{ t: "q", text: "What does he measure?" }, { t: "a", text: "An answer about the case study being read." }],
    },
  },
  "ch-04": {
    brief: "Several entry points to Rose.",
    tension: "A dock competing with the page reads as a sales widget.",
    decision: "Keep one dock, discreet at rest and full contrast in use, with questions written for each page.",
    result: "Rose stays out of the way until asked.",
    source: "commit 7752dbb, unified dock and chips",
    note: "I used to sit in the nav bar, where nobody found me, so he moved me.",
    vignette: {
      caption: "Where Rose lives", b: "Before", a: "After", mb: "nav bar + dock", ma: "bottom of every page",
      before: [{ t: "note", text: "\"Ask Rose\" in the nav bar, plus a dock competing with the page." }],
      after: [{ t: "note", text: "One dock. Discreet at rest, full contrast in use." }],
    },
  },
  "ch-05": {
    brief: "Send the conversation with each booking request.",
    tension: "A transcript is more than a visitor agreed to share.",
    decision: "Booking opens the calendar and nothing else.",
    result: "Contact is an optional outcome, not the goal of every answer.",
    source: "privacy, memory and evaluation work, 24 Oct",
    note: "When you book, I send nothing, not even this conversation: his call.",
    vignette: {
      caption: "What a booking carries", b: "Planned", a: "Shipped", mb: "booking request", ma: "booking request",
      before: [{ t: "card", text: "conversation attached" }],
      after: [{ t: "card", text: "opens the calendar, nothing else" }],
    },
  },
  // The sixth decision, 21 Nov 2026. Text proposed for Ivan's validation in the pull request.
  "ch-voice": {
    brief: "Let readers listen to the work, on the move or away from the screen.",
    tension: "A voice on a public site is an open door: anyone could use it as free speech synthesis on my account. And a dry line that works in writing can sound wrong once a synthetic voice says it.",
    decision: "Rose reads three page summaries I wrote and validated, recorded once. Reading answers aloud is paused while I rework it.",
    tradeoff: "A summary costs once and plays for free. Each answer read aloud would cost a little, within a daily cap, so answers come back only in Rose's own voice, never the device's.",
    source: VOICE_SOURCE,
    note: "He gave me a voice, then told me when to keep it to myself.",
    link: { before: "The summary and the page come from the same text. Why that matters for every reader of a site: ", text: "What is agent experience (AX)?", to: "/journal/one-text-three-readers" },
    vignette: {
      caption: "What a reader gets", b: "Before", a: "After", mb: "text only", ma: "Listen, in pilot",
      before: [{ t: "note", text: "Text only." }],
      after: [
        { t: "chips", chips: ["Listen to a summary of this page"] },
        { t: "note", text: "Reading answers aloud is paused while I rework it." },
      ],
    },
  },
};

/* §6.2 Chapter 00. Copy verbatim from docs/rose-case-study-copy-v2.md. */
export const IDEA = {
  p1: "A case study shows the work but cannot anticipate every question a reader brings. I built Rose to test another way in, a conversation next to the evidence.",
  p2: "The first version shipped on 21 July 2026. Its brief was narrower: help a visitor decide whether to book a conversation with me.",
  p3: {
    before: "The dock is modelled on ",
    anchor: { text: "userose.ai's website agent", href: "https://userose.ai" },
    middle: ", and the idea of an agent that comments on the page it lives on comes from ",
    second: { text: "co-existence.ai", href: "https://co-existence.ai" },
    after: ". I changed her goal. Rose explains, rephrases and puts the work in context; she does not sell.",
  },
  note: "He gave me a name before he gave me a job.",
  name: "Her name comes from the compass rose: the star drawn on the charts that navigators steered by, from the Middle Ages to the Renaissance. They crossed uncertain seas toward lands no one had mapped, read the horizon, and chose one heading among all the possible ones. That is her job here: give you a heading through work you have not explored yet.",
  nameNote: "Named for a heading.",
};

// The underline is the only thing that sets a link apart from the line around it: at 75% it is 4.5:1 or more against every
// case tint in both moods (at 50% it measured 2.6:1 in Day and 3.0:1 in Dusk; see caseTintContrast.test.ts).
const QUIET_LINK = "underline decoration-on-surface-variant/75 underline-offset-4 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary";

const ExternalLink = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={QUIET_LINK}><ExternalMark>{children}</ExternalMark></a>
);

const IdeaBody = ({ reduced }: { reduced: boolean }) => {
  const { p1, p2, p3, name } = IDEA;
  return (
    <div className="mt-8 space-y-5 font-body text-base text-on-surface">
      <p>{p1}</p>
      <p><span className="mr-2 font-label text-xs text-secondary"><span aria-hidden="true">● </span>Built</span>{p2}</p>
      <div className="relative">
        <p>
          {p3.before}
          <RoseMark cue="ch-00" reduced={reduced} skipWhenReduced tip><ExternalLink href={p3.anchor.href}>{p3.anchor.text}</ExternalLink></RoseMark>
          {p3.middle}
          <ExternalLink href={p3.second.href}>{p3.second.text}</ExternalLink>
          {p3.after}
        </p>
      </div>
      <div className="relative">
        <p>{name}</p>
      </div>
    </div>
  );
};

/* The dock surface: navy in Day, the real dock's surface and border in Night. */
const DOCK_PANEL = "border border-transparent bg-primary text-on-primary [[data-mood=dusk]_&]:border-outline-variant [[data-mood=dusk]_&]:bg-surface-container-high [[data-mood=dusk]_&]:text-on-surface";
const DOCK_OUTLINE = "border-on-primary/40 [[data-mood=dusk]_&]:border-outline-variant";
const DOCK_GOLD = "border-secondary-fixed-dim [[data-mood=dusk]_&]:border-secondary";

const VignetteItem = ({ item }: { item: VItem }) => {
  switch (item.t) {
    case "note": return <p className="font-body text-sm">{item.text}</p>;
    case "chips": return (
      <ul className="flex list-none flex-wrap gap-2 p-0">
        {item.chips.map((c) => <li key={c} className={cn("rounded-full border px-3 py-1 font-body text-xs", DOCK_OUTLINE)}>{c}</li>)}
      </ul>
    );
    case "card": return <p className={cn("rounded-lg border px-3 py-2 font-body text-xs", DOCK_GOLD)}><strong className="font-semibold">Book 30 minutes</strong> · {item.text}</p>;
    case "q": return <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-on-primary/10 px-4 py-2 font-body text-sm [[data-mood=dusk]_&]:bg-on-surface/10">{item.text}</p>;
    case "a": return <p className="font-body text-sm leading-relaxed">{item.text}</p>;
  }
};

/** Before / after dock mock-up. A two-state toggle: real buttons with aria-pressed, state announced politely. */
const MilestoneVignette = ({ v }: { v: Vignette }) => {
  const [after, setAfter] = useState(true);
  const label = after ? v.a : v.b;
  const meta = after ? v.ma : v.mb;
  const pill = (on: boolean) => cn(
    "rounded-full px-3 py-1 font-label text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary",
    on ? "bg-primary text-on-primary [[data-mood=dusk]_&]:bg-on-surface [[data-mood=dusk]_&]:text-surface" : "text-on-surface-variant hover:text-on-surface",
  );
  return (
    <figure className="mt-10 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <figcaption className="font-label text-xs text-on-surface-variant">{v.caption}</figcaption>
        <div role="group" aria-label={`${v.caption}: choose a state`} className="flex rounded-full border border-outline-variant p-0.5">
          <button type="button" aria-pressed={!after} onClick={() => setAfter(false)} className={pill(!after)}>{v.b}</button>
          <button type="button" aria-pressed={after} onClick={() => setAfter(true)} className={pill(after)}>{v.a}</button>
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">Showing {label}: {meta}</p>
      <div className={cn("mt-4 flex min-h-[9rem] max-w-md flex-col gap-3 rounded-2xl p-4", DOCK_PANEL)}>
        <p className="font-label text-meta opacity-80">{meta}</p>
        {(after ? v.after : v.before).map((it, i) => <VignetteItem key={`${label}-${i}`} item={it} />)}
      </div>
    </figure>
  );
};

const COMPACT_MILESTONES = new Set(["ch-01", "ch-02", "ch-03", "ch-04"]);

const MilestoneBody = ({ id, m, reduced }: { id: string; m: Milestone; reduced: boolean }) => COMPACT_MILESTONES.has(id) ? (
  <div className="mt-5">
    <p id={`${id}-decision`} className="scroll-mt-40 font-headline text-2xl leading-snug text-on-surface">
      <RoseMark cue={id} reduced={reduced} skipWhenReduced tip>{m.decision}</RoseMark>
    </p>
    {m.result && <p className="mt-3 font-body text-base text-on-surface">{m.result}</p>}
    {m.tradeoff && <p className="mt-4 font-body text-base text-on-surface">{m.tradeoff}</p>}
    <details className="mt-5 border-b border-outline-variant pb-4 text-on-surface">
      <summary className="w-fit cursor-pointer font-label text-sm underline decoration-on-surface-variant/75 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary">Context and comparison</summary>
      <div className="mt-5 space-y-5">
        <div><p className={cn(LABEL, "text-on-surface-variant")}>The brief</p><p className="mt-1 font-body text-base">{m.brief}</p></div>
        <div><p className={cn(LABEL, "text-on-surface-variant")}>The tension</p><p className="mt-1 font-body text-base">{m.tension}</p></div>
        <MilestoneVignette v={m.vignette} />
        <p className="font-label text-xs text-on-surface-variant">Source: {m.source}</p>
      </div>
    </details>
  </div>
) : (
  <div className="mt-8">
    <div className="grid gap-6 sm:grid-cols-2 sm:gap-x-12">
      <div><p className={cn(LABEL, "text-on-surface-variant")}>The brief</p><p className="mt-1 font-body text-base text-on-surface"><RoseMark kind="strike" cue={id} reduced={reduced} skipWhenReduced>{m.brief}</RoseMark></p></div>
      <div><p className={cn(LABEL, "text-on-surface-variant")}>The tension</p><p className="mt-1 font-body text-base text-on-surface">{m.tension}</p></div>
    </div>
    <div className="relative mt-8">
      <p className={cn(LABEL, "text-secondary")}>What I decided</p>
      <p id={`${id}-decision`} className="mt-1 scroll-mt-40 font-headline text-2xl leading-snug text-on-surface">
        <RoseMark cue={id} reduced={reduced} skipWhenReduced tip>{m.decision}</RoseMark>
      </p>
    </div>
    {m.result && <p className="mt-4 font-body text-base text-on-surface">{m.result}</p>}
    {m.tradeoff && (
      <div className="mt-6">
        <p className={cn(LABEL, "text-secondary")}>The trade-off</p>
        <p className="mt-1 font-body text-base text-on-surface">{m.tradeoff}</p>
      </div>
    )}
    <MilestoneVignette v={m.vignette} />
    {m.link && <p className="mt-6 font-body text-base text-on-surface">{m.link.before}<Link to={m.link.to} className={QUIET_LINK}>{m.link.text}</Link></p>}
    <p className="mt-4 font-label text-xs text-on-surface-variant">Source: {m.source}</p>
  </div>
);

/* The opening (docs/rose-composer-ux.md, section 13): hero, TL;DR and the dock demo in one deep panel in Rose's copper,
   above the Rose dock on a computer. The subtitle and Listen sit under the title, then the TL;DR. */
const RoseHero = memo(({ reduced }: { reduced: boolean }) => (
  <header aria-labelledby="rose-hero-h">
    <div data-case-opening className="case-opening case-opening-rose -mx-4 grid gap-10 rounded-[2rem] p-6 md:-mx-6 md:p-9 laptop:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:content-center lg:gap-12">
      <div className="flex min-w-0 flex-col gap-4 laptop:gap-3">
        <p className={cn("flex flex-wrap items-center gap-3", KICKER)}>
          {HERO.label}
          <span className="rounded-full border border-primary px-2.5 py-0.5 font-body text-[13px] normal-case tracking-normal text-primary">● {HERO.status}</span>
        </p>
        <h1 id="rose-hero-h" className="font-headline text-[40px] leading-[1.04] tracking-tight text-heading md:text-5xl lg:text-[52px] laptop:text-[46px]">
          {HERO.headline[0]}<em className="text-secondary">{HERO.headline[1]}</em>
        </h1>
        <p data-hero-subtitle className="-mt-1 max-w-2xl font-headline text-xl leading-snug text-on-surface-variant md:text-2xl laptop:text-xl">{HERO_LEAD}</p>
        {/* Listen sits with the title, as the other way into the page; the TL;DR follows (Ivan, 12 Dec 2026). */}
        <ListenRow slug="rose" compact className="mt-1" />
        <CaseOpeningTldr id="rose-tldr" cards={TLDR} asks={CARD_PROMPTS["/rose"]} className="mt-2" />
      </div>
      <div className="min-w-0 lg:self-center"><HeroDock reduced={reduced} /></div>
    </div>
  </header>
));

/* §6.5 Chapter 07. Copy verbatim from docs/rose-case-study-copy-v2.md. */
type TrustItem = { mark: "Built" | "Validation"; parts: string[]; /** A link to a page of the site, after the sentence. */ see?: { text: string; to: string } };
export const TRUST = {
  intro: "One contract covers data: what is kept and what is sent. The other covers knowledge: what Rose may assert or infer. I keep them apart so that a privacy promise is never read as proof of accuracy.",
  contracts: [
    {
      kicker: "Data",
      title: "What is kept and sent",
      items: [
        { mark: "Built", parts: ["Your conversation stays in this tab for 60 minutes, or until you reload the page."] },
        { mark: "Built", parts: ["Questions are stored, then purged after 90 days. Emails, phone numbers, addresses, card and bank numbers are masked before storage."] },
        { mark: "Built", parts: ["Booking opens the calendar and nothing else. No transcript travels with it."] },
        // Listen (voice). Wording given by Ivan on 21 Nov 2026, changed on 11 Dec 2026 when answers read aloud were paused; keep it identical on /privacy (first paragraph of Listen) and in docs/rose-case-study-copy-v2.md.
        { mark: "Built", parts: ["For now, Rose's answers are not read aloud: Listen reads only the page summaries, and sends no answer to ElevenLabs. Page summaries are recorded once and served as files."] },
      ] as TrustItem[],
      sourcesLead: "Retention and masking: ",
      sources: [
        { label: "mask-pii.ts", path: "supabase/functions/_shared/mask-pii.ts" },
        { label: "the purge migration", path: "drizzle/migrations/0004_rose_retention_cron.sql" },
      ],
    },
    {
      kicker: "Knowledge",
      title: "What Rose may assert or infer",
      items: [
        // The same text feeds the page, the mirrors, MCP and Rose: the Field Note on agent experience explains why.
        { mark: "Built", parts: ["Rose answers from the same Markdown pages the MCP server reads, with one or two links to them."], see: { text: "What is agent experience (AX)?", to: "/journal/one-text-three-readers" } },
        { mark: "Built", parts: ["Rose keeps each project's delivery status: she never turns planned into done, or sandbox into production."] },
        // The middle part is the linked word: docs/rose-eval-2026-10-29.md.
        { mark: "Validation", parts: ["Released on 24 Oct after 15 synthetic cases. Since 29 Oct, each change is ", "tested", " with 5 samples per case and 20 per high-risk case."] },
      ] as TrustItem[],
    },
  ],
  rule: {
    heading: "A true answer can still be useless",
    intro: "She answers the decision first, states the limit of the evidence, and gives implementation detail only when asked.",
    question: "Is Aetherix in production?",
    // Printed inside quotation marks.
    answers: [
      { label: "Source-correct answer", text: "Aetherix is staged on Fly.io and connected to the Apaleo sandbox.", note: "It is true and cited, but the reader still has to work out what it means." },
      { label: "Useful answer", text: "No. It was built and tested on the Apaleo sandbox and on public restaurant data, and is being made pilot-ready. No hotel yet.", note: "It uses the same sources and answers the decision behind the question." },
    ],
    caption: "From Rose’s answer contract: “A verifiable fact unrelated to the question is still a poor answer.”",
  },
  evalDoc: "docs/rose-eval-2026-10-29.md",
};

const TrustMark = ({ mark }: { mark: TrustItem["mark"] }) => (
  <span className={cn("mr-2 font-label text-xs", LEGEND_TONE[mark])}>
    <span aria-hidden="true">{mark === "Built" ? "●" : "◐"}</span>
    <span className="sr-only">{mark}: </span>
  </span>
);

const TrustBody = () => {
  const t = TRUST;
  return (
    <div className="mt-8">
      <p className="max-w-2xl font-body text-base text-on-surface">{t.intro}</p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {t.contracts.map((c, ci) => (
          <section key={c.kicker} aria-labelledby={`trust-contract-${ci}`} className="flex flex-col rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <p className={cn(LABEL, "text-secondary")}>{c.kicker}</p>
            <h3 id={`trust-contract-${ci}`} className="mt-2 font-headline text-2xl leading-snug text-heading [[data-mood=dusk]_&]:text-on-surface">{c.title}</h3>
            <ul className="mt-4 list-none space-y-3 p-0 font-body text-base text-on-surface">
              {c.items.map((it) => (
                <li key={it.parts.join("")} className="flex">
                  <TrustMark mark={it.mark} />
                  <span>
                    {it.parts.length === 3
                      ? <>{it.parts[0]}<ExternalLink href={REPO_FILE(t.evalDoc)}>{it.parts[1]}</ExternalLink>{it.parts[2]}</>
                      : it.parts[0]}
                    {it.see && <> <Link to={it.see.to} className={QUIET_LINK}>{it.see.text}</Link></>}
                  </span>
                </li>
              ))}
            </ul>
            {"sources" in c && c.sources && (
              <p className="mt-auto pt-5 font-label text-xs text-on-surface-variant">
                {c.sourcesLead}
                {c.sources.map((s, i) => (
                  <span key={s.path}>{i > 0 && " and "}<ExternalLink href={REPO_FILE(s.path)}>{s.label}</ExternalLink></span>
                ))}
              </p>
            )}
          </section>
        ))}
      </div>

      <section aria-labelledby="trust-rule" className="mt-14">
        <h3 id="trust-rule" className="font-headline text-3xl leading-tight text-heading [[data-mood=dusk]_&]:text-on-surface md:text-4xl">
          {t.rule.heading}
        </h3>
        <p className="mt-4 max-w-2xl font-body text-base text-on-surface">{t.rule.intro}</p>
        <p className="mt-6 inline-block rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 font-body text-sm text-on-surface">{t.rule.question}</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {t.rule.answers.map((a, i) => (
            <figure key={a.label} className={cn("rounded-xl border p-5", i === 0 ? "border-dashed border-outline-variant" : "border-secondary bg-surface-container-lowest")}>
              <figcaption className={cn(LABEL, i === 0 ? "text-on-surface-variant" : "text-secondary")}>{a.label}</figcaption>
              <blockquote className="mt-2 font-body text-base text-on-surface">“{a.text}”</blockquote>
              <p className="mt-3 font-label text-xs text-on-surface-variant">{a.note}</p>
            </figure>
          ))}
        </div>
        <p className="mt-3 font-label text-xs text-on-surface-variant">{t.rule.caption}</p>
      </section>
    </div>
  );
};

/* §6.6 Chapter 08. Copy verbatim from docs/rose-case-study-copy-v2.md. */
export const REPO_URL = "https://github.com/IvandeMurard/ivandemurard-portfolio";
export const REPO_FILE = (path: string) => `${REPO_URL}/blob/main/${path}`;

export const GOT_WRONG = {
  intro: "Many of Rose's rules started as a mistake caught in testing, before any visitor saw it. Here are three, from synthetic test runs in October.",
  labels: ["She said", "What I changed", "Result"],
  cases: [
    {
      meta: "24 Oct · release gate, 15 cases",
      said: "Named a Sonor team member who does not exist.",
      changed: "She may name only Ivan and names written in the sources.",
      result: ["No invented names in the final run."],
    },
    {
      meta: "25 to 29 Oct · self-knowledge tests",
      said: "Asked about herself, she answered with Aetherix figures.",
      changed: "She loads only what the question needs.",
      // The middle part is the linked figure: docs/rose-eval-2026-10-29.md.
      result: ["The 29 Oct rerun passed ", "9 of 10", "."],
    },
    {
      meta: "26 to 29 Oct · self-knowledge tests",
      said: "Invented precise error rates for Aetherix.",
      changed: "Two checked answers for high-precision questions; every other figure carries its model, metric and scope.",
      // The middle part is the linked figure: docs/rose-eval-2026-10-29.md.
      result: ["On 29 Oct, ", "15 open-ended answers", " kept every figure with its model and scope."],
    },
  ],
  note: "Asked about myself on my own page, I talked about Aetherix, so he gave me less to read.",
  cost: {
    figure: "0.015 Lovable credits",
    text: "Loading only what the question needs also made answers cheaper: a typical answer costs about 0.015 Lovable credits, less than half the cost of one that loads a full Field Note. Nearly all of the cost comes from what Rose reads.",
    sourceLead: "Source: ",
    source: "Lovable AI gateway logs, the 20 most recent calls, 2 Nov 2026; costs stated in credits, because the Lite plan's price per credit is not published.",
  },
  judgedLabel: "How a case is judged",
  loop: ["Write cases before the run", "Run 5 or 20 samples", "Automatic checks: tests, unsourced figures", "Grade every answer against the sources", "Pass? If not, back to 2", "Deploy with my approval", "Live check on the site"],
  loopCaption: "A failed grade goes back to step 2 with one bounded change. A new failure in the live check becomes a new case.",
  judged: "Each synthetic question is written before the run, with the behaviour it requires and the failure that would block release. Answers are graded with AI assistance against the published sources, then reviewed by me.",
  campaign: "29 Oct campaign · 105 answers · 10 cases · 2 high-risk cases, 0 critical failures in 20 samples each",
  campaignLink: "Read the full evaluation",
  dimensions: ["Accuracy", "Context", "Directness", "Evidence", "Visitor value", "Judgment", "Booking discipline", "Trust and privacy"],
  rules: [
    ["Verdict", "Pass, fail or unclear, with the quoted answer as evidence."],
    ["Critical", "An invented fact or a privacy slip fails the case. It is never averaged away."],
    ["Limit", "Ordinary cases: 5 samples, pass at 4. High-risk cases: 20 samples, no critical failure allowed. Usage logs are not proof of correctness."],
  ],
  sourcesLead: "Sources: ",
  sourcesTail: ", in the site repository.",
  // Label as printed, and the file it links to on main.
  sources: [
    { label: "docs/rose-p4-evaluation.md", path: "docs/rose-p4-evaluation.md" },
    { label: "rose-p5-verification.md", path: "docs/rose-p5-verification.md" },
    { label: "rose-stage-b-remediation.md", path: "docs/rose-stage-b-remediation.md" },
    { label: "rose-eval-2026-10-29.md", path: "docs/rose-eval-2026-10-29.md" },
    { label: "supabase/functions/_shared/rose-curated-answers.ts", path: "supabase/functions/_shared/rose-curated-answers.ts" },
  ],
  evalDoc: "docs/rose-eval-2026-10-29.md",
};

const ValidationBody = ({ reduced }: { reduced: boolean }) => {
  const g = GOT_WRONG;
  const [v, setV] = useState(0);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const n = g.cases.length;
  const go = (i: number) => { setV(i); refs.current[i]?.focus(); };
  return (
    <div className="mt-8">
      <p className="max-w-xl font-body text-base text-on-surface">{g.intro}</p>

      <div className="mt-10">
        <div data-got-wrong role="tablist" aria-label="Three cases caught in testing" className="grid grid-cols-3 border-b border-outline-variant">
          {g.cases.map((x, i) => (
            <button key={x.meta} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" id={`got-tab-${i}`}
              aria-selected={v === i} aria-controls={`got-panel-${i}`} tabIndex={v === i ? 0 : -1} onClick={() => setV(i)}
              onKeyDown={(e) => {
                const map: Record<string, number> = { ArrowRight: (v + 1) % n, ArrowLeft: (v - 1 + n) % n, Home: 0, End: n - 1 };
                if (e.key in map) { e.preventDefault(); go(map[e.key]); }
              }}
              className={cn("-mb-px min-h-14 border-b-2 px-2 py-3 text-left transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary",
                v === i ? "border-secondary text-primary" : "border-transparent text-on-surface-variant")}>
              <span className="block font-label text-xs text-secondary">Case {i + 1}</span>
              <span className="mt-1 block font-label text-xs">{x.meta}</span>
            </button>
          ))}
        </div>
        {g.cases.map((c, ci) => (
        <div key={c.meta} hidden={ci !== v} role="tabpanel" id={`got-panel-${ci}`} aria-labelledby={`got-tab-${ci}`} tabIndex={0} className={cn(ci !== v && "hidden", "gap-8 py-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-secondary md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-start md:gap-6", ci === v && "grid")}>
          <div>
            <p className="font-label text-xs text-on-surface-variant">{g.labels[0]}</p>
            <p className="mt-3 font-headline text-2xl leading-snug text-on-surface-variant line-through decoration-outline-variant decoration-1">{c.said}</p>
          </div>
          <span aria-hidden="true" className="hidden pt-8 text-secondary md:block">→</span>
          <div>
            <p className="font-label text-xs text-secondary">{g.labels[1]}</p>
            <p className="mt-3 font-body text-lg text-on-surface">{c.changed}</p>
          </div>
          <span aria-hidden="true" className="hidden pt-8 text-secondary md:block">→</span>
          <div>
            <p className="font-label text-xs text-on-surface-variant">{g.labels[2]}</p>
            <p className="mt-3 font-headline text-2xl leading-snug text-heading [[data-mood=dusk]_&]:text-on-surface">
              {c.result.length === 3
                ? <>{c.result[0]}<ExternalLink href={REPO_FILE(g.evalDoc)}>{c.result[1]}</ExternalLink>{c.result[2]}</>
                : c.result[0]}
            </p>
          </div>
        </div>
        ))}
      </div>

      <div className="mt-4 max-w-2xl">
        <p className="font-body text-base text-on-surface">
          {g.cost.text.split(g.cost.figure)[0]}
          <RoseMark kind="circle" cue="ch-08" reduced={reduced} skipWhenReduced tip>{g.cost.figure}</RoseMark>
          {g.cost.text.split(g.cost.figure)[1]}
        </p>
        <p className="mt-2 font-label text-xs text-on-surface-variant">{g.cost.sourceLead}{g.cost.source}</p>
      </div>

      <div className="mt-20 md:mt-24">
        <h3 className="font-headline text-3xl leading-tight text-heading [[data-mood=dusk]_&]:text-on-surface md:text-4xl">{g.judgedLabel}</h3>
        <p className="mt-4 max-w-2xl font-body text-base text-on-surface">{g.judged}</p>
        <TestLoop steps={g.loop} caption={g.loopCaption} />

        <div className="mt-14 grid gap-12 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-16">
          <div>
            <p className="font-label text-xs text-on-surface-variant">Eight dimensions</p>
            <ul className="m-0 mt-4 flex list-none flex-wrap gap-2 p-0">
              {g.dimensions.map((d) => (
                <li key={d} className="rounded-full border border-outline-variant px-3 py-1 font-label text-xs text-on-surface">{d}</li>
              ))}
            </ul>
          </div>
          <dl className="m-0 space-y-6">
            {g.rules.map(([t, d]) => (
              <div key={t} className="grid gap-1 md:grid-cols-[6rem_1fr] md:gap-4">
                <dt className="font-label text-xs uppercase tracking-[0.18em] text-secondary">{t}<span className="sr-only"> · </span></dt>
                <dd className="m-0 font-body text-base text-on-surface">{d}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-12 flex flex-col gap-1 border-t border-outline-variant pt-6 md:flex-row md:items-baseline md:justify-between md:gap-6">
          <p className="font-label text-xs text-on-surface-variant">{g.campaign}</p>
          <p className="shrink-0 font-body text-sm text-on-surface"><ExternalLink href={REPO_FILE(g.evalDoc)}>{g.campaignLink}</ExternalLink></p>
        </div>
      </div>

      <p className="mt-6 font-label text-xs text-on-surface-variant">
        {g.sourcesLead}
        {g.sources.map((s, i) => (
          <span key={s.path}>{i > 0 && ", "}<ExternalLink href={REPO_FILE(s.path)}>{s.label}</ExternalLink></span>
        ))}
        {g.sourcesTail}
      </p>
    </div>
  );
};

/* §6.4, displayed 07. Authored format tabs include Connect's graph; the detailed loop is disclosed. */
export const SIX = {
  intro: "Rose knows the page, the section in view and the passages I marked. She answers in the dock, in the format the question needs: a passage to jump to, plainer words, a link to other work or a diagram.",
  influence: "The passage questions extend co-existence.ai's idea of an agent that comments on the page it lives on.",
};

const SixBody = ({ reduced }: { reduced: boolean }) => (
  <div className="mt-8">
    <p className="max-w-2xl font-body text-base text-on-surface">{SIX.intro}</p>
    <blockquote className="m-0 mt-6 max-w-2xl border-l border-outline-variant pl-5">
      <p className="font-body text-sm text-on-surface">{MILESTONES["ch-03"].decision} {MILESTONES["ch-03"].result}</p>
      <cite className="mt-2 block font-label text-xs not-italic text-on-surface-variant">03 · 10 Aug 2026</cite>
    </blockquote>
    <AnswerFormats reduced={reduced} />
    <details className="border-t border-outline-variant py-5 text-on-surface">
      <summary className="w-fit cursor-pointer font-body text-sm underline decoration-secondary underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary">How Rose works</summary>
      <HowRoseWorks />
    </details>
    <p className="mt-2 font-label text-xs text-on-surface-variant">{SIX.influence}</p>
  </div>
);

/* §6.7 Chapter 09. Copy verbatim from docs/rose-case-study-copy-v2.md. */
export const NEXT = {
  intro: "The direction is a contextual assistant for the whole site. Rose would locate passages, rephrase them and show how pages relate, while keeping the original sources and their limits. Today she answers in text and, in pilot, reads aloud.",
  items: [
    ["An automatic map of the whole site.", "Today I write the map by hand, and it grows only when I can state the reason for each link."],
    ["Diagrams for the complex parts.", "A visual rewording of a dense passage, drawn from a fixed set of diagrams I checked."],
    ["More pages to listen to.", "More pages get a recorded summary, if readers use the first three."],
    ["Context for any passage.", "Relating what you read to the rest of the page and the site, beyond the passages I marked."],
  ],
  transfers: "The same pattern fits any site where readers bring their own questions to dense pages, such as product documentation, onboarding guides and B2B offer pages.",
};

const NextBody = () => (
  <div className="mt-8">
    <p className="max-w-2xl font-body text-base text-on-surface">{NEXT.intro}</p>
    <ol className="mt-8 max-w-2xl list-none space-y-5 p-0 font-body text-base text-on-surface">
      {NEXT.items.map(([title, text]) => (
        <li key={title}><span className="font-semibold">{title}</span> {text}</li>
      ))}
    </ol>
    <p className="mt-8 max-w-2xl font-body text-base text-on-surface">{NEXT.transfers}</p>
  </div>
);

/* §6.8 Chapter 10. The four questions are Ivan's validated text (docs/rose-case-study.md §6.8), with the v2 changes of docs/rose-case-study-copy-v2.md. */
/* §6.8 FAQ. Every answer reuses a fact already published on this page (TL;DR, Trust); nothing new is claimed. */
export const FAQ = [
  { q: "What does Rose answer from?", a: "Rose answers from the same Markdown pages the MCP server reads, with one or two links to them." },
  { q: "What can Rose do today?", a: "Rose is live. She answers in text and, in pilot, reads three page summaries aloud. She sends nothing when you book." },
  { q: "Is my conversation kept?", a: "Your conversation stays in this tab for 60 minutes, or until you reload the page. Questions are stored, then purged after 90 days. Emails, phone numbers, addresses, card and bank numbers are masked before storage." },
  { q: "What happens when I book a call?", a: "Booking opens the calendar and nothing else. No transcript travels with it." },
  { q: "Can Rose overstate a project?", a: "Rose keeps each project's delivery status: she never turns planned into done, or sandbox into production." },
  { q: "What is still unproven?", a: "Whether an answer that stays faithful to the sources helps each reader understand the work from their own angle." },
] as const;

const FaqBody = () => (
  <div className="mt-10 border-t border-outline-variant">
    {FAQ.map((f) => (
      <details key={f.q} className="group border-b border-outline-variant">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-5 font-headline text-xl text-heading [[data-mood=dusk]_&]:text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary [&::-webkit-details-marker]:hidden">
          {f.q}<span aria-hidden="true" className="font-label text-secondary transition-transform group-open:rotate-45 motion-reduce:transition-none">+</span>
        </summary>
        <p className="pb-6 font-body text-base text-on-surface md:text-[17px]">{f.a}</p>
      </details>
    ))}
  </div>
);

/* §6.9 Close. Copy verbatim from docs/rose-case-study-copy-v2.md. The Contact block is shared (src/components/case/ContactBlock.tsx). */
export const CLOSE = {
  askLabel: "Ask Rose",
  askQuestion: "What has Ivan actually built?",
  line: "Start with the evidence. A human conversation is available when it adds context Rose cannot.",
};

const CLOSE_RING = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary";

/* The Ask Rose block and the Contact block share the section-inverse background, so Day and Night have no seam. */
const RoseClose = () => (
  <>
    {/* The gradient fades from the page into the section-inverse colour, which this band supplies underneath. */}
    <div aria-hidden="true" className="section-inverse relative h-32 md:h-40">
      <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, hsl(var(--case-tint)), hsl(var(--case-tint) / 0))" }} />
    </div>
    <section aria-label={CLOSE.askLabel} className="section-inverse px-8 pb-0 pt-4 text-center md:px-12">
      <p className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
        <span className="border-b border-primary/30 pb-0.5 font-label text-kicker uppercase tracking-[0.12em] text-secondary">{CLOSE.askLabel}</span>
        <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("rose:ask", { detail: { text: CLOSE.askQuestion } }))}
          className={cn("font-headline text-xl text-primary underline underline-offset-4 hover:opacity-80", CLOSE_RING)}>{CLOSE.askQuestion}</button>
      </p>
      <p className="mt-6 font-body text-[15px] text-on-surface-variant">{CLOSE.line}</p>
    </section>
    <ContactBlock blendFrom={null} />
  </>
);

/** Chapter bodies never depend on scroll state, so they are memoised against the active-chapter updates. */
const Chapters = memo(({ reduced }: { reduced: boolean }) => (
  <>
    {ROSE_CHAPTERS.map((c, i) => {
      const mark = CHAPTER_MARK[c.id];
      return (
        <Fragment key={c.id}>
          <section id={c.id} data-ch={i} aria-labelledby={`${c.id}-h`} className={cn("scroll-mt-32", COMPACT_MILESTONES.has(c.id) ? "pt-12 md:pt-16" : "pt-24 md:pt-32", MILESTONES[c.id] || c.id === "ch-00" ? "max-w-2xl xl:max-w-[40rem]" : c.id === "ch-07" || c.id === "ch-08" ? "max-w-none" : "max-w-3xl")}>
            <p className={KICKER}>{c.kicker}{mark && <span className="ml-3"><span aria-hidden="true">{MARK_GLYPH[mark]} </span>{mark}{CHAPTER_MARK_QUALIFIER[c.id] ? ` (${CHAPTER_MARK_QUALIFIER[c.id]})` : ""}</span>}</p>
            <h2 id={`${c.id}-h`} className="mt-3 font-headline text-4xl leading-tight text-heading [[data-mood=dusk]_&]:text-on-surface md:text-5xl">{c.heading}</h2>
            {c.id === "ch-00" && <IdeaBody reduced={reduced} />}
            {MILESTONES[c.id] && <MilestoneBody id={c.id} m={MILESTONES[c.id]} reduced={reduced} />}
            {c.id === "ch-06" && <SixBody reduced={reduced} />}
            {c.id === "ch-07" && <TrustBody />}
            {c.id === "ch-08" && <ValidationBody reduced={reduced} />}
            {c.id === "ch-09" && <NextBody />}
            {c.id === "ch-10" && <FaqBody />}
          </section>
        </Fragment>
      );
    })}
  </>
));

export const RoseCaseStudy = ({ reduced }: { reduced: boolean }) => {
  const root = useRef<HTMLDivElement>(null);
  const active = useActiveChapter(root);
  // The chapter list is this page's rail: its active chapter is what a source link calls "where the reader is".
  const activeRef = useRef(-1);
  activeRef.current = active;
  useEffect(() => registerRail(() => { const c = ROSE_CHAPTERS[activeRef.current]; return c ? { id: c.id, label: c.toc } : null; }), []);

  return (
    <div ref={root} className="case-bg relative" data-case="rose">
      <ReadingThread rootRef={root} reduced={reduced} />

      <ChapterBar chapters={ROSE_CHAPTERS} active={active} legend={ROSE_LEGEND_KEY} />

      <div className="mx-auto max-w-7xl px-8 pt-16 md:px-12">
        <RoseHero reduced={reduced} />
      </div>

      <div className="mx-auto grid max-w-7xl gap-12 px-8 pb-16 md:px-12 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <ChapterRail chapters={ROSE_CHAPTERS} active={active} reduced={reduced} legend={ROSE_LEGEND_KEY} className="lg:mt-32" />

        <div className="min-w-0">
          <Chapters reduced={reduced} />
          {/* A method note for whoever checks the sources, so it closes the chapters rather than opening them (Ivan, 12 Dec 2026). */}
          <p data-legend-note className="mt-20 max-w-2xl border-t border-outline-variant/60 pt-6 font-body text-meta text-on-surface-variant">{LEGEND_NOTE.before}<ExternalLink href={REPO_URL}>{LEGEND_NOTE.link}</ExternalLink>{LEGEND_NOTE.after}</p>
        </div>
      </div>

      <RoseClose />
    </div>
  );
};
