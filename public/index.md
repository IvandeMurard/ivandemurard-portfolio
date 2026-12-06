# Ivan de Murard, AI Deployment, Product & Customer Success, Paris

AI Deployment, Product & Customer Success · Paris

## From field problems to better services.

I design and test AI services to improve how operations really work. Before that, I worked in IT projects, SaaS and customer success, and co-founded Sonor.

Each project says what runs, what was tested and what is not proven yet.

## 01 · Flagship: Aetherix

The F&B agent for boutique hotels. It works inside the tools the hotel already runs, its PMS and WhatsApp: one recommendation a day, the manager's reply, the outcome recorded next to it. Built to improve with every day it runs.

[Read the Aetherix case](https://ivandemurard.com/aetherix)

Built and tested on the Apaleo sandbox and on public restaurant data. 0 real users. Being made pilot-ready; no hotel yet.

Hero: Aetherix · WhatsApp · mock-up. Three days at Maison Lumen, a fictional hotel in the Apaleo sandbox (synthetic data, real services, seed 42): https://github.com/IvandeMurard/Hospitality-Multi-agent-Architecture/tree/096509806333661409ab682b7d9e498ca7a67bcd/demo/closed-loop

### Day 1 · Who's right?

- Evening: covers expected 101. Why 101: usual level 87; hotel 98% full +9, New Year's Day +8, season +7, weather −6; other factors −4. High confidence: 94–109 covers on 4 nights out of 5. Staffing: 7 servers, 2 hosts, 3 runners, 5 kitchen staff, on the hotel's own rules (usual night: 5, 2, 2, 3).
- Manager (WARN): I'd say 79 covers instead. The simulated manager averages the last 4 Thursdays: 69, 81, 72 and 95.
- Next morning (GO): Actual: 95 covers. Forecast 101: 6% off, inside the 94–109 range. Your estimate 79: 17% off.

### Day 10 · It refuses

- Evening: covers expected 85. Why 85: usual level 85; Saturday +17, hotel 59% full −14, weather −5; other factors +2. High confidence: 78–92 covers on 4 nights out of 5. Staffing: 6 servers, 2 hosts, 2 runners, 4 kitchen staff, on the hotel's own rules (usual night: 5, 2, 2, 3).
- Manager (GO): OK
- Next morning (STOP): Yesterday's POS figure (900 covers) is implausible. It was discarded and will not feed learning. Could you check the till export? (A corrupted till export injected by the demo to test the guard: the figure exceeds what the restaurant can seat.)

### Day 17 · It sees it coming

- Evening: covers expected 82. Why 82: usual level 84; Saturday +17, hotel 64% full −11, weather −6; other factors −2. High confidence: 75–90 covers on 4 nights out of 5. Staffing: 6 servers, 2 hosts, 2 runners, 4 kitchen staff, on the hotel's own rules (usual night: 5, 2, 2, 3).
- Manager (GO): OK
- Next morning (WARN): Actual: 92 covers. Forecast 82: 11% off, outside the 75–90 range. That is the third under-estimate in a row: demand seems to be shifting (a new contract? a recurring group?). The weekly recalibration will take it into account.

## 02 · Selected projects

### Rose (GO · Live, voice in pilot)
Contextual assistant · knows the page you are reading · answers from the site's own text · voice in pilot.
Rose answers questions about the page you are reading, from the site's own text. Next, she will locate passages, rephrase them and connect pages across the site. The case study shows how I built her and the decisions I made. Agents can read the same site through a public MCP endpoint and native Markdown. [Read the case](https://ivandemurard.com/rose)

### Lore (GO · Evaluated)
Evaluation harness · 64 cases · pure-function graders · hard safety tier.
Captures the tacit knowledge a retiring technician never wrote down and returns it to a junior on the shop floor by voice, always behind the procedure.

### Anima (STOP · Compliance Gated)
Synthetic PoC. Architecture ready, deployment frozen until the data-protection impact assessment (DPIA) clears.
What a hotel knows about its guests sits in one person's head or in scattered tools, so needs are met late. Anima helps teams anticipate them and adapt the stay, from what guests chose to share, with less strain on operations.

### Compass (WARN · Partial)
APUR BDCom 2023 shopfront census · BODACC legal notices · INSEE Sirene · 85,418 units · every figure with its source, licence and date.
Every address has a story. Compass helps entrepreneurs choose premises that fit their project, with the context listings leave out: past trades, how often the place changed hands, the neighbourhood around it and, next, its amenities. Make informed decisions, envision your project.

### Sonor (DARK · MVP shipped · stopped 2022)
0→1 with 4 co-founders, backed by Banque des Territoires. No contract closed; we stopped in 2022.
A two-year B2G SaaS I co-founded with three partners, to help cities reduce noise pollution with open data.

## 03 · Field Notes

Methods, tested on systems I built. [All notes](https://ivandemurard.com/journal)

- [What is an LLM evaluation harness?](https://ivandemurard.com/journal/harnesses-graders-closed-loops) For deciding whether an agent is ready to ship. Read the note.
- [Where should an agent's responsibility end?](https://ivandemurard.com/journal/agent-boundaries-aetherix) For deciding what a model may do on its own. Read the note.
- [Whose truth is the ground truth?](https://ivandemurard.com/journal/whose-truth-is-the-ground-truth) For deciding what your product learns from. Read the note.

## 04 · Contact

I design, build and evaluate AI services for operations.

Open to AI Deployment Strategist, AI Implementation and Customer Success roles.

- Book a call: https://cal.com/ivandemurard/discussion-and-introduction
- Email Ivan: ivandemurard@gmail.com
- Ask your AI: a menu with Perplexity (https://www.perplexity.ai/search?q=...), ChatGPT (https://chatgpt.com/?q=...) and Claude (https://claude.ai/new?q=...), each opening a new tab prefilled with: "Read https://ivandemurard.com/llms.txt and summarise what Ivan de Murard has built and shipped, and which roles he would be strong in. Cite the pages you used." "Copy the prompt" copies the same prompt for any other assistant.

## Evidence across projects

- [Operational integration](https://ivandemurard.com/aetherix): PMS sandbox, MCP, WhatsApp.
- [Agent evaluation](https://ivandemurard.com/journal/harnesses-graders-closed-loops): Lore, 64 cases.
- [Human feedback and outcomes](https://ivandemurard.com/journal/decision-ledger): Decision Ledger, sandbox.
- [Customer deployment](https://ivandemurard.com/cv): 22 European cities, SaaS onboarding.
