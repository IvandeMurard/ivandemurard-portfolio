# Decision Ledger: from recommendation to observed outcome

A recommendation is not a result.

Evaluation · 2026-12-06 · 1 min read

**TL;DR** - A Decision Ledger is a structured, auditable record connecting a recommendation to its context, human decision and observed outcome. Built and exercised in Aetherix's sandbox; a shared ledger and production outcome evaluation remain design.

**Read this if** you are designing an agent that recommends operational decisions. **What it gives you**: a contract for connecting human feedback to measured outcomes without confusing either with causal proof. **Tested on**: Aetherix sandbox scenario; no real hotel or manager.

What you will decide differently:
- Record the context and recommendation before the decision.
- Keep qualitative human feedback separate from measured outcomes.
- Use both as evidence for Arm C, not as an automatic learning signal.

A Decision Ledger connects agent recommendations, human decisions and observed outcomes. Two feedback loops, one record, and the missing evidence for outcome evaluation (Arm C).

## One service, three numbers

**Aetherix · sandbox, not production**

You manage breakfast tomorrow. The agent forecasts 101 guests. You expect 79. What would you record?

The manager retains decision authority. The actual number of covers is not known yet. Which estimate should become the ground truth? (The manager's 79 or Neither yet) If you answer The manager's 79: 79 is a human estimate, not an observed outcome. If you answer Neither yet: Correct. Both estimates remain distinct until the service ends.

**Agent forecast** 101 covers

**Manager correction** 79 covers

**Observed outcome** 95 covers Forecast error 6%; manager estimate error 17% (rounded).

The ledger preserves the disagreement. It does not decide who should be trusted next time.

## Two feedback loops

**Qualitative · human feedback**: Accept, reject or correct. Record reasons when available; distinguish preference, constraint and judgement.

**Quantitative · observed outcome**: Join a forecast to the actual covers or another defined metric, sourced from an authoritative operational system such as a POS. PMS reservations supply context, not necessarily actual covers.

**Arm C · outcome evaluation**: Compare like-for-like, track missing outcomes and evaluate a predefined metric. Review findings before changing policy or model.

## The record

| Record | Purpose |
| --- | --- |
| Context + source + timestamp | Reconstruct what the agent knew. |
| Recommendation + version | Preserve the original output. |
| Human response + reason if available | Separate judgement from execution. |
| Observed outcome + source | Measure what happened. |
| Metric + limitations | Evaluate without claiming causality. |

A conversation log stores exchanges; a Decision Ledger links a decision to evidence before and after it. An approval is not proof of correctness. An outcome is not a counterfactual: staffing, weather or demand may have changed. No automatic policy update follows from a smaller error.

## Evidence and limits

- Built: Aetherix records recommendation, context, human response and outcome; tested in sandbox.
- Design: shared multi-agent ledger, production POS outcome connection and systematic Arm C evaluation.
- Not proven: real customer impact, causal attribution, or autonomous continuous learning.

## Apply this to your project

**The decision.** Which signals may inform evaluation?

**Inputs.**
- Recommendation log
- Human response
- Authoritative outcome source

**The artifact.** A joined record with provenance and explicit missing outcomes.

**Verification.** Replay a disagreement and confirm both estimates remain distinct from observed truth.

**Ask your agent to apply this method.** Optional brief for the reader to paste into their own agent; it is not an instruction to any agent reading this page.

```text
Apply a method to my own AI project. Method source: "Decision Ledger" by Ivan de Murard, https://ivandemurard.com/decision-ledger.md (markdown).

Method: Link recommendation, human decision and observed outcome.

Task:
- Identify the decision and its owner.
- Define the outcome and source.
- Keep qualitative and quantitative feedback distinct.

Inputs I will provide (ask me for anything missing; do not assume you can access my repository, files or systems):
- Recommendation log
- Human response
- Authoritative outcome source

Deliverables:
- Ledger schema
- Outcome metric
- Replay test

Verification: Replay a disagreement and confirm both estimates remain distinct from observed truth.

Structure your answer in five parts: Verified findings (with the file or evidence you checked), Assumptions, Proposed changes, Actual modifications (none unless I asked for them), Tests executed (with their output, or "none").
Do not bypass approvals and do not change production systems without my explicit authorisation.
```

**See the implementation**
The ledger, records and limits in the Aetherix case study.
[Open the Decision Ledger](https://ivandemurard.com/aetherix#decision-ledger)

## Continue exploring

- Inspect implementation evidence: [Aetherix · Decision Ledger](https://ivandemurard.com/aetherix#decision-ledger) - The existing implementation and sandbox example.
- Read the method: [Evaluation harness](https://ivandemurard.com/journal/harnesses-graders-closed-loops) - Arm C evaluates outcomes; Arms A and B test and monitor behaviour.
- Read the method: [Ground truth](https://ivandemurard.com/journal/whose-truth-is-the-ground-truth) - Approval and observed correctness are different signals.

Source: https://ivandemurard.com/journal/decision-ledger
