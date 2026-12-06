# ivandemurard.com · for agents

Public. Read-only. No key. Last updated 2026-12-06.

> Every case study, Field Note, the homepage, the CV and this page have a Markdown mirror, and a public MCP server answers with the text a person reads. Statuses and stated limits included. Nothing is upgraded for machines.

## Connect

Claude Code:

```sh
claude mcp add ivandemurard --transport http https://lzzlepzecynpztipkdcu.supabase.co/functions/v1/mcp
```

Any MCP client, over HTTP:

```sh
https://lzzlepzecynpztipkdcu.supabase.co/functions/v1/mcp
```

## Tools

- list_case_studies · every case study: slug, label, tagline, status, URL
- get_case_study · one case study in full, as Markdown; pass outline_only for its section titles, then section to read one part
- get_about · bio, CV and contact links
- list_journal_entries · every Field Note: title, date, category, excerpt
- get_journal_entry · one Field Note in full, as Markdown; pass outline_only for its section titles, then section to read one part

## Files

- /llms.txt · short index of the site, for language models
- /llms-full.txt · the whole site in one text file
- /index.md · the homepage, statuses included
- /<page>.md · the mirror of any page, e.g. /aetherix.md
- /portfolio-graph.json · Documented project and concept relationships, with reasons and evidence scope
- /journal/<slug>.md · the preferred mirror of a Field Note (legacy /<slug>.md still works)

## Field Notes

Field Notes teach transferable methods. Case studies and public repositories hold the implementation evidence. Four questions, complementary, read in any order:

- 01 Evaluate · How do you know an agent is working? · /journal/harnesses-graders-closed-loops (markdown: /journal/harnesses-graders-closed-loops.md)
- 02 Set boundaries · Where should an agent's responsibility end? · /journal/agent-boundaries-aetherix (markdown: /journal/agent-boundaries-aetherix.md)
- 03 Learn · Whose truth should an agent learn from? · /journal/whose-truth-is-the-ground-truth (markdown: /journal/whose-truth-is-the-ground-truth.md)
- 05 Record decisions · What happens after a recommendation? · /journal/decision-ledger (markdown: /journal/decision-ledger.md)
- 04 Be read · What does each reader of your product actually get? · /journal/one-text-three-readers (markdown: /journal/one-text-three-readers.md)

- Browse summaries: list_journal_entries, or /llms.txt.
- Read a method in full: get_journal_entry, or /journal/<slug>.md.
- Check the evidence: get_case_study for aetherix or lore, then the public repositories.
- Apply a method to another project: each note ends with a copyable brief. Reading this site does not authorise an agent to inspect or change anyone's project; the reader decides.

## Example

Ask about a project that stopped. The answer says it stopped.

```
→ get_case_study { "slug": "sonor" }
← Status: MVP shipped · stopped 2022 · 0→1 with 4 co-founders, backed by Banque des Territoires. No contract closed; we stopped in 2022.
  
  # Sonor
  
  B2G SaaS that turned acoustic open data into a decision tool for cities. Taken from discovery to MVP; stopped in 2022 after discovery concluded no contract would clear.
```

## Guarantees

- Pages, Markdown mirrors, llms-full.txt and MCP answers are generated from the same content files at build time. /llms.txt and Rose's instructions are written by hand and checked by tests; Rose reads the published Markdown mirrors.
- The /journal landing page has no Markdown mirror; list_journal_entries and /llms.txt carry its index.
- Every project carries its status: Pre-pilot, Maintenance, Evaluated, Compliance Gated, Partial or MVP shipped · stopped 2022.
- Figures come with their source. Illustrative figures are labelled as such.
- Read-only: an agent can read everything here, and change nothing.
- Application-level MCP call tracking resumed on 2026-11-20, server-side only. Each call records the tool used and the time, no content. The unit is the call: one script can make many, so a count says nothing about how many agents made them. Earlier counters are unverified and are not used.
- Markdown and llms.txt downloads are not counted by this application. Hosting may retain operational logs; this is not a promise of zero infrastructure logging.
- Rose's interaction measures remain separate from MCP and general site traffic.

## Contact

For a human conversation: [book 30 minutes](https://cal.com/ivandemurard/discussion-and-introduction) or [email](mailto:ivandemurard@gmail.com). The tool get_about returns the same links.
