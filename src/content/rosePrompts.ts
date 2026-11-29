/**
 * Page-aware starters for Rose, written as visitor intents (imperative, never
 * "Ivan" in the third person). Every route ends with "Book a call".
 * The visible label is what the visitor sends; `message` adds page grounding.
 */

export type RosePrompt = {
  label: string;
  message: string;
  intent?: "product" | "technical" | "culture" | "exploring";
  ariaLabel?: string;
  /** Fixed chip that opens the booking flow. */
  booking?: boolean;
};

export const BOOK_CALL: RosePrompt = {
  label: "Book a call",
  message: "I would like to book a call.",
  booking: true,
};

const p = (label: string, message: string, intent: RosePrompt["intent"]): RosePrompt => ({ label, message, intent });

const HOME = [
  p("Show me what's shipped", "Show me what's shipped across these projects.", "technical"),
  p("What's real, what's sandbox?", "Across these projects, what's real and what's still sandbox?", "technical"),
];
const PROFILE = [
  p("Summarise the PM experience", "Summarise the product management experience in a few lines.", "product"),
  p("Is this a fit for my AI PM role?", "Is this profile a fit for my AI product manager role? Ask me what you need to know.", "product"),
];
const CASE = [
  p("How does it work?", "On this case study: how does it work?", "technical"),
  p("What's its status?", "On this case study: what's its status today, and what is not built yet?", "technical"),
];

const ROUTES: Array<{ match: string; prefix?: boolean; prompts: RosePrompt[] }> = [
  { match: "/", prompts: HOME },
  { match: "/rose", prompts: [
    p("Why were you built around booking?", "Why were you built around booking first?", "exploring"),
    p("What changed between July and August?", "What changed in your design between July and August?", "exploring"),
  ] },
  { match: "/aetherix", prompts: [
    p("What has actually been built?", "On Aetherix: what has actually been built, and what remains unvalidated?", "technical"),
    p("What happens when it's wrong?", "On Aetherix: what happens when it's wrong?", "technical"),
  ] },
  { match: "/architecture", prompts: [
    p("Explain the five agents simply", "Explain the five agents of this architecture simply.", "technical"),
    p("What's built, what's design?", "In this architecture, what's built and what's still design?", "technical"),
  ] },
  { match: "/cv", prompts: PROFILE },
  { match: "/atrium", prompts: PROFILE },
  { match: "/journal", prompts: [
    p("Which Field Note should I read?", "On Field Notes: which of the four notes should I read, given what I am working on?", "technical"),
    p("Show me how the notes connect to the projects.", "Show me how the four Field Notes connect to the projects on this site.", "technical"),
  ] },
  { match: "/journal/harnesses-graders-closed-loops", prompts: [
    p("What should block an agent release?", "On the evaluation note: what should block an agent release?", "technical"),
    p("How would I apply this to my own agent?", "On the evaluation note: how would I apply this to my own agent?", "technical"),
  ] },
  { match: "/journal/agent-boundaries-aetherix", prompts: [
    p("Where should human approval sit?", "On the boundaries note: where should human approval sit?", "technical"),
    p("How does this decision change hotel operations?", "On the boundaries note: how does this decision change hotel operations?", "technical"),
  ] },
  { match: "/journal/whose-truth-is-the-ground-truth", prompts: [
    p("Why isn't approval ground truth?", "On the ground-truth note: why isn't approval ground truth?", "technical"),
    p("What can Aetherix actually learn from?", "On the ground-truth note: what can Aetherix actually learn from today?", "technical"),
  ] },
  { match: "/journal/one-text-three-readers", prompts: [
    p("What does each reader of a page get?", "On the three-readers note: what does each reader of a page actually get?", "technical"),
    p("How does Rose read the same text as agents?", "On the three-readers note: how does Rose read the same text as outside agents?", "technical"),
  ] },
  { match: "/journal/", prefix: true, prompts: [
    p("Summarise this note in 3 points", "Summarise this field note in 3 points.", "exploring"),
    p("Where is this applied?", "Where is this field note applied in the projects on this site?", "technical"),
  ] },
  { match: "/lore", prompts: [
    p("What does the voice mentor actually do?", "On Lore: what does the voice mentor actually do?", "technical"),
    p("What did the evaluation reveal?", "On Lore: what did the evaluation reveal?", "technical"),
  ] },
  ...["/sonor", "/tacet", "/compass", "/anima"].map((match) => ({ match, prompts: CASE })),
];

/** Chapter-aware starters, keyed by route then by the chapter's h2 id. */
const A = (label: string, message: string): RosePrompt => p(label, `On Aetherix: ${message}`, "technical");
export const SECTION_PROMPTS: Record<string, Record<string, RosePrompt[]>> = {
  "/aetherix": {
    "the-problem-heading": [
      A("Why not a standard dashboard?", "why not a standard dashboard on top of the PMS and POS?"),
      A("How do floor instincts get lost?", "how do floor instincts get lost between shifts?"),
    ],
    "how-it-works-heading": [
      A("Why one record a day?", "why one record a day?"),
      A("How does the daily loop work?", "how does the daily loop work, step by step?"),
    ],
    "product-strategy-heading": [
      A("Why boutique hotels first?", "why start with boutique hotels?"),
      A("What was ruled out of scope?", "what was deliberately ruled out of scope?"),
    ],
    "where-it-stands-heading": [
      A("What does 49.71% vs 55.86% mean?", "what does 49.71% vs 55.86% mean in plain words?"),
      A("What remains unproven?", "what remains unproven today?"),
    ],
    "decision-ledger-heading": [
      A("Why keep a Decision Ledger?", "why keep a Decision Ledger?"),
      A("What does the ledger record?", "what does the Decision Ledger record, and what not yet?"),
    ],
    "how-its-built-heading": [
      A("How does the CI gate block a regression?", "how does the evaluation harness block a regression in CI?"),
      A("How are the agents coordinated?", "how are the agents coordinated?"),
    ],
  },
};

export const getRosePrompts = (pathname: string, sectionId?: string | null): RosePrompt[] => {
  const path = pathname.replace(/\/+$/, "") || "/";
  const section = sectionId ? SECTION_PROMPTS[path]?.[sectionId] : undefined;
  if (section) return [...section, BOOK_CALL];
  const hit =
    ROUTES.find((r) => !r.prefix && r.match === path) ??
    ROUTES.find((r) => r.prefix && path.startsWith(r.match));
  return [...(hit?.prompts ?? HOME), BOOK_CALL];
};

export const DEFAULT_PROMPTS = [...HOME, BOOK_CALL];
