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
    p("Which Field Note should I read?", "On Field Notes: which of the five notes should I read, given what I am working on?", "technical"),
    p("Show me how the notes connect to the projects.", "Show me how the five Field Notes connect to the projects on this site.", "technical"),
  ] },
  { match: "/journal/harnesses-graders-closed-loops", prompts: [
    p("Why fail a run with 61 of 64 right?", "On the evaluation note: why was a run with 61 answers out of 64 right declared a failure?", "technical"),
    p("How would I apply this to my own agent?", "On the evaluation note: how would I apply this to my own agent?", "technical"),
  ] },
  { match: "/journal/agent-boundaries-aetherix", prompts: [
    p("Why not let one model predict and act?", "On the boundaries note: why not let one model both predict and act?", "technical"),
    p("Where would I draw this line in my agent?", "On the boundaries note: how would I decide where to draw this line in my own agent?", "technical"),
  ] },
  { match: "/journal/whose-truth-is-the-ground-truth", prompts: [
    p("Isn't the real guest count the truth?", "On the ground-truth note: isn't the real guest count, the next day, the truth?", "technical"),
    p("Which truth should my product learn from?", "On the ground-truth note: how do I decide which truth my own product may learn from without a human?", "technical"),
  ] },
  { match: "/journal/one-text-three-readers", prompts: [
    p("What does each reader of a page get?", "On the three-readers note: what does each reader of a page actually get?", "technical"),
    p("How do I check what agents get from my site?", "On the three-readers note: how would I check what agents actually get from my own site?", "technical"),
  ] },
  { match: "/journal/decision-ledger", prompts: [
    p("Why isn't a recommendation a result?", "On the Decision Ledger note: why isn't a recommendation a result?", "technical"),
    p("How would I apply this to my own agent?", "On the Decision Ledger note: how would I apply this to my own agent?", "technical"),
  ] },
  { match: "/journal/", prefix: true, prompts: [
    p("How would I apply this to my project?", "How would I apply this field note to my own project?", "technical"),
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

/** Rose case study: Rose speaks of herself, so starters address her as "you". */
const R = (label: string, message: string): RosePrompt => p(label, `On the Rose case study: ${message}`, "exploring");
SECTION_PROMPTS["/rose"] = {
  "ch-00-h": [
    R("Why a portfolio you can question?", "why build a portfolio visitors can question?"),
    R("What did you take from userose.ai?", "what did you take from userose.ai and co-existence.ai?"),
  ],
  "ch-01-h": [
    R("Why was the funnel dropped?", "why was the qualification funnel dropped?"),
    R("What did the four intents cost?", "what did the four intent chips cost in trust?"),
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
    R("Which formats are built?", "which answer formats are built and which are in design?"),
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
    C("What can the MCP server do?", "what can the MCP server do, and what not?"),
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
    S("What would you change?", "what would Ivan change, looking back?"),
    S("What is a neo-agency drift?", "what was the neo-agency drift, and what did it cost?"),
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
    TC("Why a headless twin instead of a dashboard?", "why build a headless engine instead of another dashboard?"),
    TC("What does Tacet anticipate?", "what street conditions does Tacet anticipate?"),
  ],
  "problem-heading": [
    TC("What does environmental blindness cost a hotel?", "what does environmental blindness cost a hotel?"),
    TC("Why is past booking data blind to the street?", "why can't past booking data see what happens in the street?"),
  ],
  "solution-heading": [
    TC("Why publish rules instead of a screen?", "why publish rules instead of building another screen?"),
    TC("How does Tacet explain its reasoning?", "how does Tacet explain its reasoning to the people using it?"),
  ],
  "architecture-heading": [
    TC("How do street signals get in?", "how do street, weather and crowd signals enter Tacet?"),
    TC("Why expose it through MCP?", "why expose Tacet through MCP?"),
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
    TC("How do Tacet and Aetherix work together?", "how do Tacet and Aetherix work together?"),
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
    AN("Can memory exist without surveillance?", "how does Anima remember what a guest said without building an invasive profiling file?"),
  ],
  lineage: [
    AN("Why a memory node instead of a CRM?", "why build a guest memory node instead of another CRM?"),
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
    AN("How does it fit existing hotel systems?", "how does Anima connect to existing hotel systems?"),
    AN("What is still synthetic?", "what remains synthetic in Anima today?"),
  ],
};

const LO = (label: string, message: string): RosePrompt => p(label, `On Lore: ${message}`, "product");
SECTION_PROMPTS["/lore"] = {
  "loss-heading": [
    LO("What leaves when senior techs retire?", "what knowledge leaves when senior technicians retire?"),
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
    LO("How does Lore avoid false consensus?", "why will Lore refuse to say technicians agree unless two sources confirm it?"),
    LO("Who stands behind an answer?", "how is each answer traced back to the people who gave it?"),
  ],
  "evaluation-heading": [
    LO("How do you know it holds?", "how is Lore tested, and what do the tests check?"),
    LO("Why automatic graders?", "why grade answers with automatic checks instead of opinions?"),
  ],
  "honesty-heading": [
    LO("Where does Lore stand?", "where does Lore stand today?"),
    LO("What was actually built?", "what part of Lore was built, and what remains exploration?"),
  ],
  "purpose-heading": [
    LO("What is accompanied autonomy?", "what does accompanied autonomy mean for a junior technician?"),
    LO("Why keep reasoning per aircraft?", "what does keeping the reasoning per aircraft add to the maintenance log?"),
  ],
  "role-heading": [
    LO("What was built at the hackathon?", "what was built during the hackathon, and what came after?"),
    LO("Is the hackathon build still what runs?", "is the hackathon build what runs today?"),
  ],
};

/** Field Notes: starters drawn from the note's own text, keyed by its h2 ids. */
const DL = (label: string, message: string): RosePrompt => p(label, `On the Decision Ledger note: ${message}`, "technical");
SECTION_PROMPTS["/journal/decision-ledger"] = {
  "one-service": [
    DL("What does each of the three numbers tell me?", "in the breakfast example, what does each of the three numbers tell me?"),
    DL("Does a closer forecast mean better staffing?", "the forecast was closer than the manager, so did the hotel put the right team on shift?"),
  ],
  "feedback-loops": [
    DL("Why keep feedback and outcomes apart?", "why keep a manager's feedback separate from the measured outcome?"),
    DL("Where should the guest count come from?", "where should the observed guest count come from?"),
  ],
  "record-contract": [
    DL("How is this different from a chat log?", "how is a Decision Ledger different from a conversation log?"),
    DL("Why record what the team actually did?", "why record the team and hours actually worked?"),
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
    BD("What does a wrong forecast actually cost?", "what does a wrong forecast actually cost a hotel?"),
    BD("Why not draw the line by technology?", "why draw the line where the consequence changes instead of where the technology changes?"),
  ],
  "why-one-model-collapses": [
    BD("What is lost when one model does both?", "what is lost when one component both reads the situation and decides what to do?"),
    BD("Why can't one feedback loop serve both?", "why do a forecast and a recommendation need different feedback?"),
  ],
  "where-the-line-landed": [
    BD("Who owns each of the five jobs?", "who owns each of the five jobs in the loop, and how is each one checked?"),
    BD("What happens once the manager replies?", "what happens once the manager replies to the recommendation?"),
  ],
  "what-the-split-buys": [
    BD("How is the forecast checked on its own?", "how is the forecast checked on its own, and on what data today?"),
    BD("What did the 30-day simulation show?", "what did the simulated 30-day scenario show?"),
  ],
  "what-it-cost": [
    BD("How good is the forecast, really?", "how good is the forecast on the public benchmark?"),
    BD("What is a closed loop on a declared truth?", "what does a closed loop on a declared truth mean?"),
  ],
  "what-i-would-have-lost": [
    BD("Why is a rule in a prompt not enough?", "why is a rule written in a prompt not enough?"),
    BD("How is a rule like this tested?", "how is a rule like \"never act on a low-confidence forecast\" tested?"),
  ],
};

const EV = (label: string, message: string): RosePrompt => p(label, `On the evaluation note: ${message}`, "technical");
SECTION_PROMPTS["/journal/harnesses-graders-closed-loops"] = {
  "1-the-vocabulary-through-the-driving-test": [
    EV("Why is a grader not an alert?", "why is a grader not an alert?"),
    EV("What turns an open loop into a closed one?", "what turns an open loop into a closed loop?"),
  ],
  "2-three-arms-and-what-each-product-can-afford": [
    EV("Why can't one arm replace another?", "why can't one arm of evaluation replace another?"),
    EV("Why does Aetherix run one and a half loops?", "why does Aetherix run one and a half loops instead of two?"),
  ],
  "3-working-against-reliable-five-dimensions": [
    EV("What separates working from reliable?", "what separates a working agent from a reliable one?"),
    EV("Why are Lore's two gaps in the same arm?", "why do Lore's two missing dimensions both belong to runtime monitoring?"),
  ],
  "4-the-reliability-pyramid": [
    EV("Why must the base come first?", "why must the case set and failure definitions come before every other layer?"),
    EV("Which layer is still unevaluated?", "which layer of the pyramid is still unevaluated, and why does it matter?"),
  ],
  "5-evaluation-as-a-contract": [
    EV("Why write the tests before the code?", "why write the case set before the first line of model code?"),
    EV("How did a prompt rule become code?", "how did Lore's procedure rule move from a prompt to code?"),
  ],
  "6-acceptance-criteria-the-part-everyone-skips": [
    EV("Why give each severity tier its own threshold?", "why does each severity tier get its own threshold?"),
    EV("Why is a crash not a failure?", "why is a crash reported as an error and not as a failure?"),
  ],
  "7-the-canary-and-why-it-was-invalidated": [
    EV("Why prove the measurement holds still?", "why must a measurement hold still before a threshold may block a merge?"),
    EV("Why was the rule narrowed instead of dropped?", "why was the zero-variance rule narrowed to the safety tier instead of dropped?"),
  ],
  "8-adversarial-review-who-grades-the-grader": [
    EV("Why not let the prompt's author grade?", "why shouldn't the person who wrote the prompt write all the graders?"),
    EV("Can I reproduce the regression run?", "can I reproduce the regression run myself, and what does it need?"),
  ],
  "9-confidence-three-things-people-conflate": [
    EV("Why isn't a model's confidence a measurement?", "why isn't a confidence the model writes itself a measurement?"),
    EV("What does calibration require?", "what does calibration require?"),
  ],
  "10-human-in-the-loop-by-design-or-by-default": [
    EV("What makes a human step by design?", "what makes a human step in the loop by design rather than by default?"),
    EV("Who decides when a system acts alone?", "who decides when a system may act without a human?"),
  ],
  "11-signals-ontology-priors": [
    EV("Why did Lore mix up two aircraft?", "why did Lore answer about one aircraft with another aircraft's record?"),
    EV("How does Aetherix keep hotels apart?", "how does Aetherix keep one hotel's data out of another's?"),
  ],
  "12-what-a-harness-finds-that-no-unit-test-sees": [
    EV("Why was a perfect run not trusted?", "why were the answers read, rather than trusted, when all 64 cases passed?"),
    EV("Why not re-freeze the baseline?", "after the graders were fixed, why was the baseline not re-frozen to turn the run green?"),
  ],
  "13-two-harnesses-and-which-one-this-is": [
    EV("What is the other meaning of harness?", "what is the other meaning of harness, and how does it relate to this one?"),
    EV("What does the agent literature leave out?", "what does the writing on agent harnesses leave out?"),
  ],
};

const GT = (label: string, message: string): RosePrompt => p(label, `On the ground-truth note: ${message}`, "technical");
SECTION_PROMPTS["/journal/whose-truth-is-the-ground-truth"] = {
  "1-what-truth-means-here": [
    GT("What if it learns only from approvals?", "what happens if a product learns only from what people approve?"),
    GT("What is a counterfactual truth?", "what is a counterfactual truth?"),
  ],
  "2-a-tuesday-station-by-station": [
    GT("How can a recommendation price its mistakes?", "how can a recommendation price the cost of short-staffing against over-staffing?"),
    GT("Why record a disagreement nobody settles?", "why record the manager's disagreement on staffing if nobody can settle it?"),
  ],
  "3-a-yes-is-not-a-right": [
    GT("How does an acceptance rate get gamed?", "how does an acceptance rate get gamed?"),
    GT("Why watch ignored replies hardest?", "why watch ignored recommendations hardest?"),
  ],
  "4-the-truth-that-never-comes-back": [
    GT("What does Lore use when no answer returns?", "what does Lore use as its reference when no answer ever returns?"),
    GT("Why does Lore invest so much before release?", "why is close to a third of Lore's code its evaluation harness?"),
  ],
  "5-what-truth-is-worth-to-a-business": [
    GT("What is recorded truth worth inside a hotel?", "what is a record of recommendations, replies and outcomes worth inside a hotel?"),
    GT("Who owns a hotel's outcome history?", "who owns a hotel's outcome history, and when should that be decided?"),
  ],
  "6-write-the-verdict-before-the-data": [
    GT("Why set the thresholds before the results?", "why set pass and fail thresholds before the first result?"),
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
    AX("Why use Aetherix's status as the test?", "why use Aetherix's status as the test for the three readers?"),
    AX("What if a stale file rounds a status up?", "what goes wrong if a stale file rounds Aetherix's status up?"),
  ],
  "2-read-it-like-a-machine": [
    AX("What went wrong with automatic Markdown?", "what went wrong when the hosting converted pages to Markdown?"),
    AX("Why fetch my pages with curl?", "why fetch my own pages with curl rather than a browser?"),
  ],
  "3-one-source-every-surface": [
    AX("How do five surfaces stay in sync?", "how do five surfaces keep saying the same thing?"),
    AX("What catches a surface that drifts?", "what catches a surface that drifts from its source?"),
  ],
  "4-rose-lives-in-the-page": [
    AX("How can an agent audit your answers?", "how can an outside agent audit your answers?"),
    AX("Why are your answers signed?", "why is each of your answers signed by the server?"),
  ],
  "5-map-outline-section": [
    AX("Why not hand agents the whole site?", "why not hand an agent the whole site in one file?"),
    AX("How do headings work as an API?", "how do good headings work as an API for agents?"),
  ],
  "6-what-this-site-counts-and-from-when": [
    AX("Why was the first counter dropped?", "why was the first counter of agent calls dropped?"),
    AX("What does the site not count?", "what agent reads does the site not count, and why?"),
  ],
};
