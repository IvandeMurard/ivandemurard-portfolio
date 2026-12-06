# The Decision Ledger: What happens after an AI recommendation in hotel operations?

A recommendation is not a result.

Evaluation · 2026-12-06 · 2 min read

**TL;DR** - A Decision Ledger is a structured, auditable record connecting a recommendation to its context, human decision and observed outcome. Built and exercised in Aetherix's sandbox; a shared ledger and production outcome evaluation remain design.

**Read this if** you are designing an agent that recommends operational decisions. **Tested on**: Aetherix sandbox scenario; no real hotel or manager.

What you will decide differently:
- Record the context and recommendation before the decision.
- Keep qualitative human feedback separate from measured outcomes.
- Record what the team actually did before evaluating a staffing decision.

A Decision Ledger connects agent recommendations, human decisions and observed outcomes. One breakfast service shows which evidence can judge a forecast and what is missing to evaluate staffing.

## One service, three numbers

**Aetherix · sandbox service**

You manage breakfast tomorrow. The agent forecasts 101 guests. You expect 79. What would you record?

The manager retains decision authority. The actual number of covers is not known yet. Which estimate should become the ground truth? (The manager's 79 or Neither yet) If you answer The manager's 79: 79 records the manager’s estimate. The count arrives after service. If you answer Neither yet: Correct. Both estimates remain distinct until the service ends.

**Agent forecast** 101 covers

**Manager correction** 79 covers

**Observed outcome** 95 covers Forecast error 6%; manager estimate error 17% (rounded).

The agent missed by 6 guests and the manager by 16. Did the hotel put the right team on shift? We still need the hours actually worked and what guests experienced at the peak.

**Which observation answers which question?**
An override records judgement. The count measures forecast error. Each answers a different question about this service.
[Whose truth is the ground truth?](https://ivandemurard.com/journal/whose-truth-is-the-ground-truth)

## Two sources of feedback

**Qualitative · human feedback**: Accept, reject or correct. Record reasons when available; distinguish preference, constraint and judgement.

**Quantitative · observed outcome**: Join a forecast to the actual covers or another defined metric, sourced from an authoritative operational system such as a POS. Reservations describe expected demand. Check how the hotel counts guests served.

**Arm C · outcome evaluation**: Compare like-for-like, track missing outcomes and evaluate a predefined metric. Review findings before changing policy or model.

## The record

| Record | Purpose |
| --- | --- |
| Context + source + timestamp | Reconstruct what the agent knew. |
| Recommendation + version | Preserve the original output. |
| Human response + reason if available | Separate judgement from execution. |
| Action executed + time | Record the team and hours actually worked, or mark unknown. |
| Observed outcome + source | Measure what happened. |
| Metric + limitations | Evaluate without claiming causality. |

A conversation log stores exchanges; a Decision Ledger links a decision to evidence before and after it. An approval is not proof of correctness. An outcome is not a counterfactual: staffing, weather or demand may have changed. No automatic policy update follows from a smaller error.

## How a record becomes a test

| Proposed use | What it requires |
| --- | --- |
| Arm A · offline replay | A domain owner validates the expected behaviour before an override becomes a regression case. |
| Arm B · in service | Check that the decision has a source and owner. Flag missing outcomes after their due time. |
| Arm C · after service | Compare forecasts to covers for the same service. Evaluate staffing against its own cost and service criteria. |

Aetherix proposes weekly adjustments on constructed data. A named approver authorises each change, which can be rolled back. A production pilot would have to measure the next version against the same criteria.

Imagine two tour groups eating at once before an excursion. A manager could expect fewer guests overall and still request another server for the peak. Peritia, the proposed hotel knowledge agent, could ask whether the explanation is specific to today or worth documenting. A domain owner would review a recurring practice before it became a rule.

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
