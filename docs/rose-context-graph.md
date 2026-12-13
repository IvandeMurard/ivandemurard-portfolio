# Rose's context: Ivan's map of relations and the pages of earlier questions (13 Dec 2026)

Decided by Ivan, 13 Dec 2026, after the selection bar (docs/rose-composer-ux.md, section 16). The goal: relate the question to the rest of the site with links Ivan wrote, and to the pages where the visitor asked earlier, without guessing.

## What Rose received before

- The page in view: address, title, section (`body.page`).
- The conversation: the last 20 messages. The last 3 visitor questions resolve a vague "it" or "this" to a project named earlier.
- Not the page an earlier question was asked on. Not the pages read. Not the map of relations (`src/content/portfolio-graph.json`), which was shown on /rose (chapter 07, Connect) and served by the MCP server, but never loaded into Rose's context.

## Track 1: the map of relations

- `scripts/generate-rose-history.ts` writes `supabase/functions/_shared/rose-graph.generated.ts` from `portfolio-graph.json`. Prebuild `--check` catches drift, as it does for Rose's knowledge.
- `supabase/functions/_shared/rose-graph.ts` maps the page to its nodes, by `url` with the anchor ignored, and `/rose` to the `rose` node. The node whose anchor matches the section in view comes first.
- Rose receives only the edges that touch those nodes, 8 at most. Order: edges that join the page to a page of an earlier question, then the page's first nodes, documented before design.
- Each edge is quoted with Ivan's link, reason and status. The block tells Rose to use a relation only when it helps, and to keep its status ("design" is planned, not built). She must never extend a relation, chain two into a new claim, or invent one.
- No new data from the visitor: the map is Ivan's text.

## Track 2: the page of each question

- The dock sends each question with `metadata.rose_page`, the path it was asked on. The path stays with the conversation in the tab (sessionStorage, 60 minutes).
- `rose-chat` keeps `rose_page` from a visitor turn's metadata (a string of 200 characters at most). `roseHistoryPages` aligns it with `roseHistoryQuestions`. The metadata never reaches the model.
- `earlierQuestionPages` keeps distinct safe paths (the same allowlist as the page path), other than the current page, three at most. The context then says "Earlier in this conversation the visitor asked questions on …". It also says this is where they asked, not proof of what they read.
- Bridging edges are marked in the map block.

## Data contract

- /privacy, "Talking to Rose": each question carries the address of the page it was asked on, kept in the tab's conversation. Rose does not receive the pages read without asking.
- Rose's capabilities (`roseHistory.ts`, regenerated) and the Trust chapter ("Epistemic integrity") say the same.
- Not sent: the reading trail (pages viewed without a question). That is track 3, still under study.

## Deployment

`rose-chat` and `_shared` change: the server side only takes effect once `rose-chat` is redeployed through Lovable, with Ivan's approval. Until then, the browser sends `rose_page` and the current server ignores it (its metadata schema drops unknown keys).

## Not measured yet

Whether the relations improve answers is not established. The Stage B script (`scripts/rose-stage-b-check.ts`) now passes the same pages, so a run can compare answers on multi-page journeys.
