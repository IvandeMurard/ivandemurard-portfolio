/**
 * Page-aware starters for Rose, written as visitor intents (imperative, never
 * "Ivan" in the third person). Every route ends with "Book a call".
 * The visible label is what the visitor sends; `message` adds page grounding.
 */

import { layerStepId } from "@/content/layerSteps";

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

/** The homepage Rose card: a temporary product-and-recruiting invitation, not new route defaults. */
export const HOME_ROSE_COMPASS_PROMPTS: RosePrompt[] = [
  p(
    "Why build an assistant into a portfolio?",
    "Why did Ivan build an assistant directly into his portfolio?",
    "product",
  ),
  p(
    "What do you refuse to answer?",
    "What are your guardrails, and what do you refuse to answer?",
    "exploring",
  ),
  BOOK_CALL,
];

const PROFILE = [
  p("Which pilot ended in daily use?", "On the CV: which pilot ended with teams using the tool unaided, and how?", "product"),
  p("Is this profile a fit for my role?", "Is this profile a fit for the role I am hiring for? Ask me what you need to know.", "product"),
];

const ROUTES: Array<{ match: string; prefix?: boolean; prompts: RosePrompt[] }> = [
  { match: "/", prompts: HOME },
  { match: "/rose", prompts: [
    p("Why were you built around booking?", "Why were you built around booking first?", "exploring"),
    p("Could my site use an agent like you?", "Could my own site use an agent like you, and what would it need?", "exploring"),
  ] },
  { match: "/aetherix", prompts: [
    p("What happens when it's wrong?", "On Aetherix: what happens when it's wrong?", "technical"),
    p("Would this work in my hotel?", "On Aetherix: would this work in my hotel, and what would a pilot need?", "technical"),
  ] },
  { match: "/architecture", prompts: [
    p("What does the split buy a hotel?", "On the architecture note: what does splitting the system into five agents buy a hotel?", "technical"),
    p("How would this apply to my system?", "On the architecture note: how would this architecture apply to my own system?", "technical"),
  ] },
  { match: "/cv", prompts: PROFILE },
  { match: "/atrium", prompts: PROFILE },
  { match: "/journal", prompts: [
    p("Which Field Note should I read?", "On Field Notes: which of the five notes should I read, given what I am working on?", "technical"),
    p("Which project tested each method?", "On Field Notes: which project tested each of the five methods?", "technical"),
  ] },
  { match: "/journal/harnesses-graders-closed-loops", prompts: [
    p("Why fail a run with 61 of 64 right?", "On the evaluation note: why was a run with 61 answers out of 64 right declared a failure?", "technical"),
    p("How do I apply this to my agent?", "On the evaluation note: how would I apply this to my own agent?", "technical"),
  ] },
  { match: "/journal/agent-boundaries-aetherix", prompts: [
    p("Why not one model for everything?", "On the boundaries note: why not let one model both predict and act?", "technical"),
    p("Where would I draw the line?", "On the boundaries note: how would I decide where to draw this line in my own agent?", "technical"),
  ] },
  { match: "/journal/whose-truth-is-the-ground-truth", prompts: [
    p("Isn't the guest count the truth?", "On the ground-truth note: isn't the real guest count, the next day, the truth?", "technical"),
    p("What should my product learn from?", "On the ground-truth note: how do I decide which truth my own product may learn from without a human?", "technical"),
  ] },
  { match: "/journal/one-text-three-readers", prompts: [
    p("What does each reader of a page get?", "On the three-readers note: what does each reader of a page actually get?", "technical"),
    p("How do I check what agents see?", "On the three-readers note: how would I check what agents actually get from my own site?", "technical"),
  ] },
  { match: "/journal/decision-ledger", prompts: [
    p("Why isn't a recommendation a result?", "On the Decision Ledger note: why isn't a recommendation a result?", "technical"),
    p("How do I apply this to my agent?", "On the Decision Ledger note: how would I apply this to my own agent?", "technical"),
  ] },
  { match: "/journal/", prefix: true, prompts: [
    p("How do I apply this to my project?", "How would I apply this field note to my own project?", "technical"),
    p("Where is this applied?", "Where is this field note applied in the projects on this site?", "technical"),
  ] },
  { match: "/lore", prompts: [
    p("What does Lore actually do?", "On Lore: what does the voice mentor actually do?", "technical"),
    p("Could this work in my trade?", "On Lore: could this work in my own trade, and what would it need?", "technical"),
  ] },
  { match: "/sonor", prompts: [
    p("What can noise data tell a city?", "On Sonor: what can noise data tell a city?", "exploring"),
    p("What lesson applies to my product?", "On Sonor: which lesson from Sonor applies to my own product?", "exploring"),
  ] },
  { match: "/tacet", prompts: [
    p("What does a hotel miss outside?", "On Tacet: what does a hotel miss about what happens outside its walls?", "product"),
    p("Would this work for my hotel?", "On Tacet: would this work for my hotel?", "product"),
  ] },
  { match: "/compass", prompts: [
    p("What can an address reveal?", "On Compass: what can public data reveal about an address before a lease is signed?", "product"),
    p("Could I check an address myself?", "On Compass: could I check an address myself, and how?", "product"),
  ] },
  { match: "/anima", prompts: [
    p("Why should a guest never ask twice?", "On Anima: why should a guest never have to ask twice?", "product"),
    p("What would my hotel need first?", "On Anima: what would my hotel need before using guest memory?", "product"),
  ] },
  { match: "/case-studies", prompts: [
    p("Why say what isn't proven?", "Why does each case study say what is not proven yet?", "exploring"),
    p("Which project fits my problem?", "Which project on this site is closest to my problem? Ask me what you need to know.", "exploring"),
  ] },
  { match: "/contact", prompts: [
    p("Why AI deployment roles?", "Why is Ivan looking for AI deployment and customer success roles?", "product"),
    p("Is this profile a fit for my role?", "Is this profile a fit for the role I am hiring for? Ask me what you need to know.", "product"),
  ] },
  { match: "/privacy", prompts: [
    p("Who reads my questions?", "Who reads the questions I send Rose, and for how long are they kept?", "exploring"),
    p("What should I avoid typing?", "What should I avoid typing in a question to Rose?", "exploring"),
  ] },
];

/** Chapter-aware starters, keyed by route then by the chapter's h2 id. */
const A = (label: string, message: string): RosePrompt => p(label, `On Aetherix: ${message}`, "technical");
/**
 * One question per TL;DR card of a case opening, keyed by the card's title: the card's own small "Ask Rose" button
 * sends it. Drawn from the card's text, under the same rule as the dock's starters (docs/rose-composer-ux.md, 11).
 */
export const CARD_PROMPTS: Record<string, Record<string, RosePrompt>> = {
  "/aetherix": {
    "The problem": p("Who decides tomorrow's covers?", "On Aetherix: who decides tomorrow's covers today, and how?", "technical"),
    "The bet": p("Why check it the next morning?", "On Aetherix: why check each recommendation against the next morning?", "technical"),
    Today: p("What is Maison Lumen?", "On Aetherix: what is Maison Lumen, and what runs on it?", "technical"),
    "Still open": p("What would prove the forecast?", "On Aetherix: what would prove the forecast on a real hotel?", "technical"),
  },
  // Approved by Ivan, 12 Dec 2026. On /rose, "you" is Rose, and each answer is in /rose.md, /lore.md or /tacet.md
  // (Tacet's "Today" and "Still open" once its TL;DR is in the mirror).
  "/rose": {
    "The problem": p("What do you add to the page?", "On the Rose case study: the page is there to read, so what do you add to it, and what is still in design?", "exploring"),
    "Six decisions": p("Which decision changed your job?", "On the Rose case study: which decision changed your job, from qualifying visitors to explaining the work?", "exploring"),
    Today: p("Why record the summaries once?", "On the Rose case study: why record the page summaries once, and why are your answers not read aloud?", "exploring"),
    "Still open": p("Do your answers help me understand?", "On the Rose case study: do your answers help me understand the work, and how sure are you of that?", "exploring"),
  },
  "/lore": {
    "The problem": p("Why do search tools fall short?", "On Lore: why do tools that search manuals and procedures fall short?", "product"),
    "The bet": p("Why never contradict the procedure?", "On Lore: why does Lore complete the procedure and never contradict it?", "product"),
    Today: p("What do the 64 cases test?", "On Lore: what do the 64 cases test, and what is a safety miss?", "product"),
    "Still open": p("What if the model degrades?", "On Lore: what would happen if the model degraded, with no monitoring in production?", "product"),
  },
  "/tacet": {
    "The problem": p("What does a strike do to pricing?", "On Tacet: what does a strike, street works or a heatwave do to a hotel's pricing?", "product"),
    "The bet": p("Who approves the pricing rules?", "On Tacet: who approves the pricing rules Tacet publishes, and how?", "product"),
    Today: p("What does maintenance mode mean?", "On Tacet: what does maintenance mode mean for Tacet since July 2026?", "product"),
    "Still open": p("What would a field test need?", "On Tacet: what would a test in the field, on real bookings, need?", "product"),
  },
};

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
      A("How is a bad release stopped?", "how is a release that makes answers worse stopped before it ships?"),
      A("How are the agents coordinated?", "how are the agents coordinated?"),
    ],
  },
};

/** Rose case study: Rose speaks of herself, so starters address her as "you". */
const R = (label: string, message: string): RosePrompt => p(label, `On the Rose case study: ${message}`, "exploring");
SECTION_PROMPTS["/rose"] = {
  "ch-00-h": [
    R("Why a portfolio you can question?", "why build a portfolio visitors can question?"),
    R("What did you take from userose.ai?", "what did you take from userose.ai and co-existence.ai?"),
  ],
  "ch-01-h": [
    R("Why stop qualifying visitors?", "why did you stop working as a qualification funnel?"),
    R("What did the four buttons cost?", "what did the four fixed intent buttons cost in trust?"),
  ],
  "ch-02-h": [
    R("Why questions written per page?", "why replace the fixed intents with questions written for each page?"),
    R("What stayed constant?", "what stayed constant when the intents were removed?"),
  ],
  "ch-03-h": [
    R("What do you know about me?", "what do you know about the visitor, and what not?"),
    R("How do you know the page I'm on?", "how do you know which page I am reading?"),
  ],
  "ch-04-h": [
    R("Why only one dock?", "why keep a single dock instead of several entry points?"),
    R("How do you stay out of the way?", "how do you stay out of the way until asked?"),
  ],
  "ch-05-h": [
    R("What do you send when I book?", "what do you send when I book a call?"),
    R("Why no transcript with bookings?", "why does no transcript travel with a booking?"),
  ],
  "ch-voice-h": [
    R("What can you read aloud?", "what can you read aloud, and what stays silent?"),
    R("How is the voice kept from abuse?", "how is the voice protected from being used as free speech synthesis?"),
  ],
  "ch-06-h": [
    R("Which answer formats exist?", "which answer formats are built and which are in design?"),
    R("How do you relate projects?", "how do you relate one project to another?"),
  ],
  "ch-07-h": [
    R("What do you keep, and for how long?", "what do you keep from a conversation, and for how long?"),
    R("Can you overstate a project?", "how do you keep each project's delivery status as published?"),
  ],
  "ch-08-h": [
    R("What did testing catch?", "what did testing catch before any visitor saw it?"),
    R("What does an answer cost?", "what does a typical answer cost, compared with one that loads a full Field Note?"),
  ],
  "ch-09-h": [
    R("What comes next for you?", "what comes next, and what is still design?"),
    R("Where else does this pattern fit?", "where else does this pattern transfer?"),
  ],
  "ch-10-h": [
    R("Where do your answers come from?", "where do your answers come from?"),
    R("What is still unproven?", "what is still unproven about you?"),
  ],
};

/** Compass and Sonor: starters written from each page's published copy. */
const C = (label: string, message: string): RosePrompt => p(label, `On Compass: ${message}`, "technical");
SECTION_PROMPTS["/compass"] = {
  "one-address-three-questions": [
    C("Why are these sales Probable?", "why are the sales at 10 rue Mandar marked as Probable?"),
    C("Why are census rows withheld?", "why are the 2017 census rows withheld?"),
  ],
  "product-strategy": [
    C("What gap does Compass fill?", "what gap does Compass fill for someone choosing a shopfront?"),
    C("Why no single score?", "why does Compass refuse a single score out of 100?"),
  ],
  "where-ai-sits": [
    C("Where is AI kept out?", "where is AI kept out of Compass, and why?"),
    C("What is planned for AI?", "what is planned for AI above the scoring core?"),
  ],
  "one-core-two-readers": [
    C("How do agents read Compass?", "how does the MCP server serve the same core as the map?"),
    C("What can an agent ask Compass?", "what can an AI agent ask Compass, and what not?"),
  ],
  "how-sure-is-it": [
    C("What do the confidence levels mean?", "what do the four confidence levels mean?"),
    C("Why is a third Probable?", "why does about a third of the corpus stay Probable?"),
  ],
  "where-it-stands": [
    C("What runs live today?", "what runs live today, and what runs on a frozen sample?"),
    C("What is still unproven?", "what is still unproven about Compass?"),
  ],
};

const S = (label: string, message: string): RosePrompt => p(label, `On Sonor: ${message}`, "exploring");
SECTION_PROMPTS["/sonor"] = {
  "hypothesis-heading": [
    S("What was the 2020 vision?", "what was the 2020 vision of a loop between a city and its residents?"),
    S("How did residents feed the loop?", "how did residents feed information into the loop?"),
  ],
  "product-heading": [
    S("What did the MVP do?", "what did the MVP do for city teams?"),
    S("Who was it built for?", "which city teams was the platform built for?"),
  ],
  "what-happened-heading": [
    S("What did cities ask for?", "what did each city ask for around the platform?"),
    S("Why no contract?", "why did no commercial discussion become a contract?"),
  ],
  "why-it-stopped-heading": [
    S("Why stop in 2022?", "why was Sonor stopped in 2022?"),
    S("What did discovery conclude?", "what did discovery conclude?"),
  ],
  "what-id-change-heading": [
    S("What would change, looking back?", "looking back, what would Ivan change?"),
    S("What did answering every need cost?", "what did answering every need a city expressed cost Sonor?"),
  ],
  "what-i-applied-next-heading": [
    S("How did Sonor shape Aetherix?", "how did the lessons from Sonor shape Aetherix?"),
    S("Why one job first?", "why start a product with one job that can be checked?"),
  ],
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

/** Tacet, Anima and Lore: starters screened for jargon and for questions that leak their answer. */
const TC = (label: string, message: string): RosePrompt => p(label, `On Tacet: ${message}`, "product");
SECTION_PROMPTS["/tacet"] = {
  "overview-heading": [
    TC("Why no dashboard?", "why build a headless engine instead of another dashboard?"),
    TC("What does Tacet anticipate?", "what street conditions does Tacet anticipate?"),
  ],
  "problem-heading": [
    TC("What does that blindness cost?", "what does environmental blindness cost a hotel?"),
    TC("Why isn't booking data enough?", "why can't past booking data see what happens in the street?"),
  ],
  "solution-heading": [
    TC("Why rules instead of a screen?", "why publish rules instead of building another screen?"),
    TC("How does Tacet explain itself?", "how does Tacet explain its reasoning to the people using it?"),
  ],
  "architecture-heading": [
    TC("How do street signals get in?", "how do street, weather and crowd signals enter Tacet?"),
    TC("How do other agents use it?", "how do other agents use Tacet, and why through MCP?"),
  ],
  "pillars-heading": [
    TC("Which signals matter most?", "which physical signals matter most, and how were they chosen?"),
    TC("How is city noise modelled?", "how does Tacet model city noise around a property?"),
  ],
  "impact-heading": [
    TC("What did Tacet show?", "what impact did Tacet show, and how was it measured?"),
    TC("Why was Tacet stopped?", "why was Tacet stopped?"),
  ],
  "synergy-heading": [
    TC("How does it help Aetherix?", "how do Tacet and Aetherix work together?"),
    TC("Why talk to Aetherix directly?", "why does Tacet talk to Aetherix directly instead of through the orchestrator?"),
  ],
  "horizon-heading": [
    TC("Which signals would come next?", "which new signals would Tacet add next?"),
    TC("Why watch the routes into a hotel?", "why would Tacet read signals on the rail lines, stations and airports around a property?"),
  ],
};

const AN = (label: string, message: string): RosePrompt => p(label, `On Anima: ${message}`, "product");
SECTION_PROMPTS["/anima"] = {
  "replay-heading": [
    AN("What does the replay show?", "what happens in the October synthetic replay?"),
    AN("Is any of this real guest data?", "does the replay use any real guest data?"),
  ],
  "the-questions": [
    AN("Why do hotels have amnesia?", "why do hotels have operational amnesia, and what does it cost guest loyalty?"),
    AN("Can memory avoid surveillance?", "how does Anima remember what a guest said without building an invasive profiling file?"),
  ],
  lineage: [
    AN("Why not just use a CRM?", "why build a guest memory instead of using another CRM?"),
    AN("Where does Anima come from?", "what ideas and earlier work does Anima build on?"),
  ],
  "memory-layers": [
    AN("What does Anima refuse to keep?", "what does Anima refuse to store?"),
    AN("How is a memory structured?", "how is what a guest said turned into a memory?"),
  ],
  confidence: [
    AN("Why do memories fade?", "why do memories lose confidence over time?"),
    AN("What if two memories disagree?", "what happens when two memories about a guest disagree?"),
  ],
  remembering: [
    AN("Can Anima guess a preference?", "how does Anima treat preferences a guest never stated?"),
    AN("Who decides what stays?", "who decides what stays in a guest's memory?"),
  ],
  "scope-gated": [
    AN("Who can see a memory?", "who can see a memory, and for what purpose?"),
    AN("Why keep hotels apart?", "why are memories kept apart between properties?"),
  ],
  "in-the-architecture": [
    AN("How does it fit hotel software?", "how does Anima connect to existing hotel systems?"),
    AN("What is still synthetic?", "what remains synthetic in Anima today?"),
  ],
};

const LO = (label: string, message: string): RosePrompt => p(label, `On Lore: ${message}`, "product");
SECTION_PROMPTS["/lore"] = {
  "loss-heading": [
    LO("What is lost when experts retire?", "what knowledge leaves when senior technicians retire?"),
    LO("Why can't manuals hold it?", "why can't manuals capture what technicians know?"),
  ],
  "modes-heading": [
    LO("Why voice first?", "why is Lore voice first?"),
    LO("What are the three modes?", "what do capture, query and log each do?"),
  ],
  "hangar-heading": [
    LO("What happens at 23:00?", "what happens in the hangar scene at 23:00?"),
    LO("What if two technicians disagree?", "what does Lore do when two technicians disagree?"),
  ],
  "thesis-heading": [
    LO("Why move from hotels to hangars?", "why apply the same thesis to aircraft maintenance?"),
    LO("What does a wrong answer cost here?", "what does a wrong answer cost in aircraft maintenance?"),
  ],
  "hazard-heading": [
    LO("Why is a confident guess dangerous?", "why is a confident guess dangerous in a hangar?"),
    LO("When does Lore refuse to answer?", "when does Lore refuse to answer?"),
  ],
  "admissible-heading": [
    LO("Why won't Lore say everyone agrees?", "why will Lore refuse to say technicians agree unless two sources confirm it?"),
    LO("Who stands behind an answer?", "how is each answer traced back to the people who gave it?"),
  ],
  "evaluation-heading": [
    LO("How do you know it holds?", "how is Lore tested, and what do the tests check?"),
    LO("Why automatic checks?", "why grade answers with automatic checks instead of opinions?"),
  ],
  "honesty-heading": [
    LO("Where does Lore stand?", "where does Lore stand today?"),
    LO("What was actually built?", "what part of Lore was built, and what remains exploration?"),
  ],
  "purpose-heading": [
    LO("How does a junior gain autonomy?", "what does accompanied autonomy mean for a junior technician?"),
    LO("Why keep reasoning per aircraft?", "what does keeping the reasoning per aircraft add to the maintenance log?"),
  ],
  "role-heading": [
    LO("What was built at the hackathon?", "what was built during the hackathon, and what came after?"),
    LO("Is that build still running?", "is the hackathon build what runs today?"),
  ],
};

/** Field Notes: starters drawn from the note's own text, keyed by its h2 ids. */
const DL = (label: string, message: string): RosePrompt => p(label, `On the Decision Ledger note: ${message}`, "technical");
SECTION_PROMPTS["/journal/decision-ledger"] = {
  "one-service": [
    DL("What does each number tell me?", "in the breakfast example, what does each of the three numbers tell me?"),
    DL("Was the right team on shift?", "the forecast was closer than the manager: does that mean the right team was on shift?"),
  ],
  "feedback-loops": [
    DL("Why separate feedback from results?", "why keep a manager's feedback separate from the measured outcome?"),
    DL("Who counts the guests served?", "where should the observed guest count come from?"),
  ],
  "record-contract": [
    DL("How is this unlike a chat log?", "how is a Decision Ledger different from a conversation log?"),
    DL("Why note who actually worked?", "why record the team and hours actually worked?"),
  ],
  evaluation: [
    DL("How does a correction become a test?", "how does a manager's correction become a test case?"),
    DL("What if two tour groups eat at once?", "if two tour groups eat at once before an excursion, how would the manager's explanation be handled?"),
  ],
  evidence: [
    DL("What is built, what is design?", "what is built today, and what is still design?"),
    DL("What has not been proven?", "what has not been proven yet?"),
  ],
};

const BD = (label: string, message: string): RosePrompt => p(label, `On the boundaries note: ${message}`, "technical");
SECTION_PROMPTS["/journal/agent-boundaries-aetherix"] = {
  "the-asymmetry": [
    BD("What does a wrong forecast cost?", "what does a wrong forecast actually cost a hotel?"),
    BD("Why draw the line at consequences?", "why draw the line where the consequence changes instead of where the technology changes?"),
  ],
  "why-one-model-collapses": [
    BD("What goes wrong with one model?", "what is lost when one component both reads the situation and decides what to do?"),
    BD("How is each job judged?", "who judges whether a forecast was right, and who judges whether an action was?"),
  ],
  "where-the-line-landed": [
    BD("Who owns each of the five jobs?", "who owns each of the five jobs in the loop, and how is each one checked?"),
    BD("What does the manager's reply do?", "what happens once the manager replies to the recommendation?"),
  ],
  "what-the-split-buys": [
    BD("How is the forecast checked?", "how is the forecast checked on its own, and on what data today?"),
    BD("What did the simulation show?", "what did the simulated 30-day scenario show?"),
  ],
  "what-it-cost": [
    BD("How good is the forecast, really?", "how good is the forecast on the public benchmark?"),
    BD("What does the split cost?", "what did splitting the system in two cost?"),
  ],
  "what-i-would-have-lost": [
    BD("Why isn't a prompt rule enough?", "why is a rule written in a prompt not enough?"),
    BD("How is a rule like this tested?", "how is a rule like \"never act on a low-confidence forecast\" tested?"),
  ],
};

const EV = (label: string, message: string): RosePrompt => p(label, `On the evaluation note: ${message}`, "technical");
SECTION_PROMPTS["/journal/harnesses-graders-closed-loops"] = {
  "1-the-vocabulary-through-the-driving-test": [
    EV("Explain the driving test analogy", "explain the driving test analogy simply."),
    EV("Why can one fault fail it all?", "why can one serious fault fail a test that is otherwise almost perfect?"),
  ],
  "2-three-arms-and-what-each-product-can-afford": [
    EV("Why test before and after launch?", "why can't testing before launch replace watching the agent in use and measuring its results?"),
    EV("Why only one and a half loops?", "why does Aetherix run only one and a half loops?"),
  ],
  "3-working-against-reliable-five-dimensions": [
    EV("Working or reliable: what differs?", "what separates a working agent from a reliable one?"),
    EV("What is Lore still missing?", "which reliability checks is Lore still missing, and why?"),
  ],
  "4-the-reliability-pyramid": [
    EV("What comes before any measure?", "what has to exist before anything can be measured?"),
    EV("What is still not measured?", "what is still not measured, and why does it matter?"),
  ],
  // The pyramid's layers, one scroll step each in the figure (LayerStack), read from the top layer down.
  [layerStepId("Base")]: [
    EV("What is a case set?", "what is a case set, and why can nothing above the base be measured without it?"),
    EV("What counts as a bad output?", "how is a bad output defined before any test runs?"),
  ],
  [layerStepId("Layer 1")]: [
    EV("How is the forecast checked?", "how is the forecast checked against the covers actually served?"),
    EV("Why a synthetic series for now?", "why is the forecast checked on a synthetic series today, and what changes with a pilot?"),
  ],
  [layerStepId("Layer 2")]: [
    EV("How are the answers checked?", "what do Lore's ten graders check in each answer?"),
    EV("When should the agent refuse?", "when should the agent refuse to answer, and how is that checked?"),
  ],
  [layerStepId("Layer 3")]: [
    EV("Why parse the manager's reply?", "why does parsing the manager's free-text reply matter for the whole loop?"),
    EV("Why isn't it measured yet?", "why is the reply parser's model not measured yet?"),
  ],
  [layerStepId("Layer 4")]: [
    EV("What makes a passage relevant?", "how is it measured whether the passages handed to the model were relevant?"),
    EV("What is Lore missing here?", "what is Lore missing at the memory recall layer?"),
  ],
  [layerStepId("Layer 5")]: [
    EV("What is an ablation, simply?", "what is a trust KPI ablation, in simple words?"),
    EV("Why does no product run it yet?", "why does neither product run this layer yet?"),
  ],
  "5-evaluation-as-a-contract": [
    EV("Why write the tests before the code?", "why write the case set before the first line of model code?"),
    EV("Why move a rule out of the prompt?", "how did Lore's procedure rule move from a prompt to code?"),
  ],
  "6-acceptance-criteria-the-part-everyone-skips": [
    EV("Are all mistakes equally serious?", "are all mistakes equally serious when testing an agent?"),
    EV("Why is a crash not a failure?", "why is a crash reported as an error and not as a failure?"),
  ],
  "7-the-canary-and-why-it-was-invalidated": [
    EV("Why run the same test twice?", "why run the same test several times before trusting its score?"),
    EV("Why was the rule softened?", "why was the rule on identical scores softened instead of dropped?"),
  ],
  "8-adversarial-review-who-grades-the-grader": [
    EV("Who should write the tests?", "why shouldn't the person who wrote the prompt write all the tests?"),
    EV("Can I run the tests myself?", "can I run these tests myself, and what does it take?"),
  ],
  "9-confidence-three-things-people-conflate": [
    EV("Can a model rate its own confidence?", "can a model rate its own confidence?"),
    EV("When can a confidence be trusted?", "what does it take for a confidence figure to be trusted?"),
  ],
  "10-human-in-the-loop-by-design-or-by-default": [
    EV("Why record the human's decision?", "why record the human's decision instead of just keeping a human in the loop?"),
    EV("Who decides if it can act alone?", "who decides when a system may act without a human?"),
  ],
  "11-signals-ontology-priors": [
    EV("Why did Lore mix up two aircraft?", "why did Lore answer about one aircraft with another aircraft's record?"),
    EV("How does Aetherix keep hotels apart?", "how does Aetherix keep one hotel's data out of another's?"),
  ],
  "12-what-a-harness-finds-that-no-unit-test-sees": [
    EV("Why was a perfect run not trusted?", "why were the answers read, rather than trusted, when all 64 cases passed?"),
    EV("Why leave the test failing?", "once the checks were fixed and the run failed, why was it left failing?"),
  ],
  "13-two-harnesses-and-which-one-this-is": [
    EV("What else does harness mean?", "what is the other meaning of harness, and how does it relate to this one?"),
    EV("What do others leave out?", "what does the writing on agent harnesses leave out?"),
  ],
};

const GT = (label: string, message: string): RosePrompt => p(label, `On the ground-truth note: ${message}`, "technical");
SECTION_PROMPTS["/journal/whose-truth-is-the-ground-truth"] = {
  "1-what-truth-means-here": [
    GT("What if it learns from approvals?", "what happens if a product learns only from what people approve?"),
    GT("What about the plan not taken?", "what can we know about the plan that was not taken?"),
  ],
  "2-a-tuesday-station-by-station": [
    GT("Which mistake costs more?", "is short-staffing or over-staffing the costlier mistake, and how can a recommendation say so?"),
    GT("Why record the manager's change?", "why record the manager's disagreement on staffing if nobody can settle it?"),
  ],
  "3-a-yes-is-not-a-right": [
    GT("How can approvals be gamed?", "how can a product game its approval rate?"),
    GT("Why watch what gets ignored?", "why watch ignored recommendations hardest?"),
  ],
  "4-the-truth-that-never-comes-back": [
    GT("What does Lore rely on instead?", "what does Lore use as its reference when no answer ever returns?"),
    GT("Why test so much before launch?", "why is close to a third of Lore's code its evaluation harness?"),
  ],
  "5-what-truth-is-worth-to-a-business": [
    GT("Why is truth an asset?", "what is a record of recommendations, replies and outcomes worth inside a hotel?"),
    GT("Who owns the hotel's data?", "who owns a hotel's outcome history, and when should that be decided?"),
  ],
  "6-write-the-verdict-before-the-data": [
    GT("Why set the bar in advance?", "why decide what counts as a pass or a fail before the first result?"),
    GT("What happens if a test fails?", "what happens if one of the four tests fails?"),
  ],
};

const AX = (label: string, message: string): RosePrompt => p(label, `On the three-readers note: ${message}`, "technical");
SECTION_PROMPTS["/journal/one-text-three-readers"] = {
  "the-day-a-machine-read-an-old-promise": [
    AX("How did a status get rounded up?", "how did a machine read a better status for Aetherix than the site showed?"),
    AX("Why did people never see it?", "why did people never see the wrong status, while machines kept it?"),
  ],
  "1-three-readers-at-once": [
    AX("Why is Aetherix's status the test?", "why use Aetherix's status as the test for the three readers?"),
    AX("What if a file is out of date?", "what goes wrong if a stale file rounds Aetherix's status up?"),
  ],
  "2-read-it-like-a-machine": [
    AX("What did machines actually get?", "what did machines actually get when they read the site?"),
    AX("Why not trust the browser?", "why not trust what the browser shows?"),
  ],
  "3-one-source-every-surface": [
    AX("How does one fact stay consistent?", "how does one fact stay the same everywhere it appears?"),
    AX("What catches an outdated copy?", "what catches a copy that falls out of date?"),
  ],
  "4-rose-lives-in-the-page": [
    AX("Can an agent check your answers?", "how can an outside agent audit your answers?"),
    AX("Why are your answers signed?", "why is each of your answers signed by the server?"),
  ],
  "5-map-outline-section": [
    AX("Why not hand agents the whole site?", "why not hand an agent the whole site in one file?"),
    AX("Why do headings matter to agents?", "why do good headings matter to agents?"),
  ],
  "6-what-this-site-counts-and-from-when": [
    AX("Why was the first counter dropped?", "why was the first counter of agent calls dropped?"),
    AX("What does the site not count?", "what agent reads does the site not count, and why?"),
  ],
};

/** Architecture note: the in-page "Ask Rose" block already asks which nodes are built, why split, tenancy and the orchestrator's memory. */
const AR = (label: string, message: string): RosePrompt => p(label, `On the architecture note: ${message}`, "technical");
SECTION_PROMPTS["/architecture"] = {
  "why-one-agent-is-not-enough": [
    AR("Why is this a product decision?", "why is splitting the agents a product decision?"),
    AR("How are the boundaries enforced?", "how are the boundaries between the agents enforced?"),
  ],
  "one-scene-four-signals": [
    AR("Why isn't guest experience an agent?", "why isn't guest experience an agent of its own?"),
    AR("Why can't a welcome be predicted?", "why can time to key be predicted, when a warm welcome cannot?"),
  ],
  "the-nodes": [
    AR("What does each agent own?", "what does each of the five agents own, and what is it not allowed to own?"),
    AR("Why doesn't Aetherix orchestrate?", "why does Aetherix execute but never orchestrate?"),
  ],
  "five-rules": [
    AR("Why can't agents call each other?", "why can't the agents call each other directly?"),
    AR("Can hotels learn from each other?", "can one hotel learn from another without sharing its own data?"),
  ],
  "what-each-node-learns": [
    AR("Which agents may adjust themselves?", "which agents may adjust themselves, and which must be checked before they ship?"),
    AR("How is the orchestrator judged?", "how is the orchestrator judged if it has no outcome of its own?"),
  ],
  "where-twins-stop": [
    AR("What is a digital twin?", "what is a digital twin, and what do hotel twins model today?"),
    AR("What do hotels not model yet?", "what does no hospitality twin model yet?"),
  ],
  "where-it-stands": [
    AR("Where can I check the statuses?", "where can I check the statuses on this page?"),
    AR("How is each agent checked?", "how does each agent earn the right to ship?"),
  ],
};

/** CV: the roles, the independent projects and the skills. Education is too thin to ground two questions. */
const CVQ = (label: string, message: string): RosePrompt => p(label, `On the CV: ${message}`, "product");
SECTION_PROMPTS["/cv"] = {
  "product-roles": [
    CVQ("What did the DomusVi pilot change?", "what did the DomusVi meal ordering pilot change for the teams?"),
    CVQ("How were seven directors aligned?", "how was governance coordinated across seven directors?"),
  ],
  "founder-builder": [
    CVQ("Why build with AI coding agents?", "why build the independent projects by directing AI coding agents?"),
    CVQ("What does Compass refuse to do?", "what does Compass refuse to do, and why?"),
  ],
  skills: [
    CVQ("Why list restaurant work?", "why does front-of-house restaurant work appear in the skills?"),
    CVQ("How are the AI skills used?", "how are the AI skills listed here used in the projects on this site?"),
  ],
};

/** About page (/atrium): the three steps and how Ivan works. The closing line keeps the page's top starters. */
const AB = (label: string, message: string): RosePrompt => p(label, `On the About page: ${message}`, "product");
SECTION_PROMPTS["/atrium"] = {
  "operations-heading": [
    AB("Why start from how work is done?", "why start from how work is actually done?"),
    AB("How do these roles connect?", "how do the front-of-house, customer success and billing roles connect to the AI projects?"),
  ],
  "products-heading": [
    AB("Why did Sonor stop?", "why did Sonor stop in 2022?"),
    AB("What did DomusVi involve?", "what did the DomusVi migration and integration project involve?"),
  ],
  "ai-services-heading": [
    AB("Why one recommendation a day?", "why does Aetherix give one covers and staffing recommendation a day?"),
    AB("What is still missing for a pilot?", "what is still missing before Aetherix can run a pilot in a hotel?"),
  ],
  "how-i-work-heading": [
    AB("Which number should a product move?", "which number should a product move, and how is it chosen?"),
    AB("When does automation cost time?", "when does automation cost people time instead of giving it back, and how would you notice?"),
  ],
};
