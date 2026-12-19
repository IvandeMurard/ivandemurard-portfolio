# Aetherix updates for the portfolio, December 2026: brief for Claude Design

Status: brief, not a decision. Date: 15 Dec 2026. Language: English, like the site.
Source of truth for every fact below: the Aetherix repository (private), merged on `main`, and the public meta-repo. This file proposes. Ivan approves each change.
Follows `docs/aetherix-updates-2026-11-08.md`. Its section 0 (audience, what to produce, project rules) applies unchanged and is not repeated here.

## 0. What to produce

An action plan in the usual format (Goal, Current state verified, What will change, Mirrors and corpus, Verification, Untouched), split into approval checkpoints. Do not build. Do not publish. Do not deploy.

## 1. What changed since the 8 Nov brief

"Built" means merged on `main` and covered by tests. It does not mean deployed or used.

| # | Fact | Where it is stated | Label | Public wording allowed |
|---|---|---|---|---|
| 1 | On the message path, the forecast now takes occupancy from the PMS sync when it has it, and the reply says so when it does not. Before, no path passed occupancy, weather or events to the model, and the figure was computed as for an empty hotel. Weather and events are shown with the forecast and do not change the figure: the model's weather input is a value set by the month, and events count as zero unless supplied | Aetherix repository, pull request 378, merged 15 Dec 2026 | Built, and deployed to the test system on 15 Dec 2026 (manual deploy workflow, run on `main` at c161ee9). Not yet checked with a forecast request there: whether occupancy reaches the figure depends on the PMS sync having a figure for that day | See section 2, two wordings |
| 2 | The forecast check in CI scored each forecast against the wrong day. It matched predictions to scenarios by position, while the model returns them sorted by date. Found and fixed on 13 Dec 2026. On the 21 original scenarios the error read 25.43% as computed and 6.01% once each forecast is matched to its own day. With one low-occupancy scenario added, the new frozen reference is 6.96% on 22 scenarios | Aetherix repository, pull request 379. Public account: `articles/eval-gate.md` and `EVAL_GATE.md` in the public meta-repo, section "What the canary did not prove" | Built. Synthetic series: a non-regression signal, not accuracy on a real hotel | See section 3 |
| 3 | Two limits of that check remain open: a day type counts as covered when one of its cases passes, and editing the scoring script does not trigger the check | Aetherix repository, backlog | Open | Not for the site |
| 4 | Two open decisions are recorded, with nothing built: a tool-agnostic, read-only connector to table-booking tools (direction given by Ivan on 13 Dec 2026), and how a staffing recommendation is judged by what happened at the service (framing of 15 Dec 2026) | Aetherix repository, `docs/context/open-decisions.md`, not yet merged | Open decisions | Not for the site |

Unchanged: no hotel connected, no design partner signed, status "Pilot-ready".

## 2. Workstream A: correct the Aetherix case study (text only)

Each "current" sentence below was found word for word on `main` of this repository on 15 Dec 2026, in the files listed. Where a sentence depends on fact 1, there are two wordings. **Now** is the wording to use until a forecast request on the test system has shown occupancy moving the figure, or the reply saying it is unknown. **After check** is the wording once it has. The fix has run on the test system since 15 Dec 2026.

| # | Current sentence | Files | Now | After check |
|---|---|---|---|---|
| A1 | New caption under the homepage demo and the "Inside the agent" demo | The homepage demo and the "Inside the agent" demo (locate the components first) | "Scripted replay on a fictional hotel, with synthetic occupancy and events." | "Scripted replay on a fictional hotel, with synthetic occupancy and events. On the test system, occupancy moves the covers figure. Weather and events are shown and do not." |
| A2 | "The loop runs daily on Maison Lumen, a fictional hotel in the Apaleo sandbox." | `src/content/aetherixCase.ts`, `public/aetherix.md`, `public/llms-full.txt`, MCP function (generated) | "The loop runs in scripted replays on Maison Lumen, a fictional hotel in the Apaleo sandbox. The automatic daily path was checked once on a test environment, with a signal injected by hand." | same |
| A3 | "The message in the demo above is real sandbox output." | `src/content/aetherixCase.ts`, `public/aetherix.md`, `public/llms-full.txt` | "The message in the demo above comes from a scripted replay." | same |
| A4 | "Maison Lumen uses occupancy from Apaleo; how accurate the forecast is on a real hotel is what a pilot will measure." | `src/content/aetherixCase.ts`, `public/aetherix.md`, `public/llms-full.txt` | "The forecast is designed to use occupancy. How accurate it is on a real hotel is what a pilot will measure." | "On the message path, the forecast takes occupancy from the PMS sync when it has it. When it does not, the reply says so. How accurate it is on a real hotel is what a pilot will measure." |
| A5 | "occupancy, the signal the product relies on" | same three files | "occupancy, the signal the product is designed to use" | same |
| A6 | "External APIs: weather and events enrich the forecast." | `public/aetherix.md`, `public/llms-full.txt` | "External APIs: weather and events are shown with the forecast. They do not change the covers figure." | same |
| A7 | Driver label "Poor weather" (short form "weather") in the forecast breakdowns "Why 101", "Why 85", "Why 82" | `src/content/homepage-loop.json` (lines 47, 119, 189 and the "why" strings), `src/components/atherix/AetherixHomepageLoop.tsx` (line 17) | Rename to "month of year", keep the numbers, update the tests | same |
| A8 | "Read. Weather is poor, and there are no local events." | `src/content/aetherixInside.ts`, `src/test/aetherixInside.test.tsx`, `public/aetherix.md`, `public/llms-full.txt` | "Read. There are no local events." | same |

Points for Ivan to decide.
- **A2 and A3** carry the 13 Dec review of the site against the repository. The sentence about the daily path matches the repository's public status ("Checked once on staging (19 Nov 2026), anomaly injected by hand on a fictional hotel"). Re-read the site text before editing.
- **A7** has a catch. The breakdown already has a "season" driver (+7 in "Why 101"). A "month of year" driver next to it can read as the same factor. Options: rename as proposed, merge the two into "season", or label the replay figures as illustrative. The numbers are scripted, not model output, which A1 now says.
- **The generated MCP function** (`supabase/functions/mcp/index.ts`) carries A2. It is never edited by hand. A red freshness test means Lovable regenerates the bundle. Importing it needs Ivan's explicit deployment authorization.
- **Mirrors.** For each change, list every surface that carries the sentence (page, Markdown mirror, `llms-full.txt`, `/agents`, MCP answers, pre-rendered pages, Rose's prompt and curated answers) and every old wording left behind.

## 3. Workstream B: the quality check (one optional addition)

The sentence "Nothing merges without passing its tests. A fixed set of scenarios runs when the decision code changes, and a measured drop blocks the merge. The forecast check uses synthetic data." (`src/content/aetherixInside.ts`, `public/aetherix.md`, `public/llms-full.txt`) stays accurate. Until 13 Dec 2026 the forecast part of it described a rule whose measurement was wrong, and that is now fixed. The two open limits in fact 3 are a reason not to strengthen it.

- **B1. No change** to the sentence.
- **B2. Add one dated correction paragraph** to `public/harnesses-graders-closed-loops.md`, section 7 ("prove the measurement holds still"). The facts are in `articles/eval-gate.md` of the public meta-repo: the canary showed the figure was stable, not that it was right. A figure never appears alone, so the paragraph carries 25.43% as computed, 6.01% on the same 21 scenarios once matched to their own days, 6.96% on 22 with the new scenario, and "synthetic series, not accuracy on a real hotel". It also says that two limits remain open.

Ivan decides. B2 adds evidence of rigor, and it is also an admission that a check was scoring forecasts against the wrong day. Keep it factual and no longer than the source. Do not present it as more than it is.

To check before any edit of that article: its figure "What checks a recommendation, station by station" shows the Aetherix eval gate as "WARN". The Aetherix repository describes the gate as blocking on exit codes 1 and 2. What "WARN" stands for in the figure is not verified.

## 4. Workstream C: nothing to publish now

- Do not write that Aetherix tracks table rotation, waiting time, service speed or staff efficiency. None of it is built, and the open decision says the recommendation is judged, never the team.
- Do not add a table-booking connector to any list of integrations. It is an open decision.
- The sentence in `src/content/journalLedger.ts` ("We still need the hours actually worked and what guests experienced at the peak") names a need, not a feature. It is accurate and stays.

## 5. Order

1. A with the "now" wordings can start immediately.
2. The fix has been deployed to the test system. Once a forecast request there has shown occupancy moving the figure, or the reply saying it is unknown, A1 and A4 switch to the "after check" wordings, as one small follow-up.
3. B only if Ivan chooses B2.
Every checkpoint needs Ivan's explicit approval. No deployment, no publication, no migration without it.

## 6. Do not

- Upgrade a status word, or write "Built" as "in production".
- Quote 6.96% without its comparison (25.43% as computed before the correction) and without "synthetic series".
- Write that the live message path uses occupancy before a forecast request on the test system has shown it.
- Edit generated files.

## 7. Sources

Aetherix repository, `main` at c161ee9 (15 Dec 2026): pull requests 378 and 379, `backend/app/services/forecast_context.py`, `docs/adr/0007-evaluation-by-design.md` (correction of 13 Dec 2026), `public-status.yml`. Public meta-repo: `EVAL_GATE.md`, `articles/eval-gate.md`. This repository at bff0e743 (15 Dec 2026).
