import type { JournalEntry } from "./journal";

export const LEDGER_ENTRY: JournalEntry = {
  slug: "decision-ledger",
  title: "The Decision Ledger: What happens after an AI recommendation in hotel operations?",
  decision: "For deciding what an agent should learn from",
  hook: "A recommendation is not a result.",
  date: "2026-12-06",
  category: "Evaluation",
  excerpt: "A Decision Ledger connects agent recommendations, human decisions and observed outcomes. One breakfast service shows which evidence can judge a forecast and what is missing to evaluate staffing.",
  tldr: "A Decision Ledger is a structured, auditable record connecting a recommendation to its context, human decision and observed outcome. Built and exercised in Aetherix's sandbox; a shared ledger and production outcome evaluation remain design.",
  glance: { audience: "you are designing an agent that recommends operational decisions.", proof: "Aetherix sandbox scenario; no real hotel or manager." },
  takeaways: ["Record the context and recommendation before the decision.", "Keep qualitative human feedback separate from measured outcomes.", "Record what the team actually did before evaluating a staffing decision."],
  related: [
    { role: "evidence", label: "Aetherix · Decision Ledger", to: "/aetherix#decision-ledger", why: "The existing implementation and sandbox example." },
    { role: "method", label: "Evaluation harness", to: "/journal/harnesses-graders-closed-loops", why: "Arm C evaluates outcomes; Arms A and B test and monitor behaviour." },
    { role: "method", label: "Ground truth", to: "/journal/whose-truth-is-the-ground-truth", why: "Approval and observed correctness are different signals." },
  ],
  body: [
    { kind: "h2", text: "One service, three numbers", id: "one-service" },
    { kind: "peak", aria: "Decision Ledger sandbox replay", kicker: "Aetherix · sandbox service", lead: "You manage breakfast tomorrow. The agent forecasts 101 guests. You expect 79. What would you record?", cols: 3,
      challenge: { rule: "The manager retains decision authority. The actual number of covers is not known yet.", question: "Which estimate should become the ground truth?", choices: ["The manager's 79", "Neither yet"], reveal: ["79 records the manager’s estimate. The count arrives after service.", "Correct. Both estimates remain distinct until the service ends."] },
      boxes: [{ label: "Agent forecast", text: "101 covers", big: true }, { label: "Manager correction", text: "79 covers", big: true }, { label: "Observed outcome", text: "95 covers", note: "Forecast error 6%; manager estimate error 17% (rounded).", big: true }],
      after: "The agent missed by 6 guests and the manager by 16. Did the hotel put the right team on shift? We still need the hours actually worked and what guests experienced at the peak." },
    { kind: "callout", title: "Which observation answers which question?", text: "An override records judgement. The count measures forecast error. Each answers a different question about this service.", link: { to: "/journal/whose-truth-is-the-ground-truth", text: "Whose truth is the ground truth?" } },
    { kind: "h2", text: "Two sources of feedback", id: "feedback-loops" },
    { kind: "cards", items: [
      { icon: "forum", title: "Qualitative · human feedback", body: "Accept, reject or correct. Record reasons when available; distinguish preference, constraint and judgement." },
      { icon: "insights", title: "Quantitative · observed outcome", body: "Join a forecast to the actual covers or another defined metric, sourced from an authoritative operational system such as a POS. Reservations describe expected demand. Check how the hotel counts guests served." },
      { icon: "verified", title: "Arm C · outcome evaluation", body: "Compare like-for-like, track missing outcomes and evaluate a predefined metric. Review findings before changing policy or model." },
    ] },
    { kind: "h2", text: "The record", id: "record-contract" },
    { kind: "table", head: ["Record", "Purpose"], rows: [["Context + source + timestamp", "Reconstruct what the agent knew."], ["Recommendation + version", "Preserve the original output."], ["Human response + reason if available", "Separate judgement from execution."], ["Action executed + time", "Record the team and hours actually worked, or mark unknown."], ["Observed outcome + source", "Measure what happened."], ["Metric + limitations", "Evaluate without claiming causality."]], caption: "Proposed fields for a portable decision record." },
    { kind: "p", text: "A conversation log stores exchanges; a Decision Ledger links a decision to evidence before and after it. An approval is not proof of correctness. An outcome is not a counterfactual: staffing, weather or demand may have changed. No automatic policy update follows from a smaller error." },
    { kind: "h2", text: "How a record becomes a test", id: "evaluation" },
    { kind: "table", head: ["Proposed use", "What it requires"], rows: [
      ["Arm A · offline replay", "A domain owner validates the expected behaviour before an override becomes a regression case."],
      ["Arm B · in service", "Check that the decision has a source and owner. Flag missing outcomes after their due time."],
      ["Arm C · after service", "Compare forecasts to covers for the same service. Evaluate staffing against its own cost and service criteria."]
    ] },
    { kind: "p", text: "Aetherix proposes weekly adjustments on constructed data. A named approver authorises each change, which can be rolled back. A production pilot would have to measure the next version against the same criteria." },
    { kind: "p", text: "Imagine two tour groups eating at once before an excursion. A manager could expect fewer guests overall and still request another server for the peak. Peritia, the proposed hotel knowledge agent, could ask whether the explanation is specific to today or worth documenting. A domain owner would review a recurring practice before it became a rule." },
    { kind: "h2", text: "Evidence and limits", id: "evidence" },
    { kind: "list", items: ["Built: Aetherix records recommendation, context, human response and outcome; tested in sandbox.", "Design: shared multi-agent ledger, production POS outcome connection and systematic Arm C evaluation.", "Not proven: real customer impact, causal attribution, or autonomous continuous learning."] },
    { kind: "h2", text: "Apply this to your project" },
    { kind: "apply", slug: "decision-ledger" },
    { kind: "callout", title: "See the implementation", text: "The ledger, records and limits in the Aetherix case study.", link: { to: "/aetherix#decision-ledger", text: "Open the Decision Ledger" } },
  ],
};
