import { describe, expect, it } from "vitest";
import { AX_SHARED_FACT, AX_FACT_SURFACES, axFigureMarkdown } from "@/content/journalAxFigures";
import { STATUSES, statusLine } from "@/content/statuses";
import { AX_ENTRY } from "@/content/journalAx";
import { renderEntryMarkdown } from "@/lib/mcp/tools/get-journal-entry";

describe("AX single-fact evidence", () => {
  it("takes the status and hotel-evidence boundary from the maintained source", () => {
    expect(AX_SHARED_FACT.status).toBe(STATUSES.aetherix.word);
    expect(AX_SHARED_FACT.boundary).toBe(STATUSES.aetherix.note);
    expect(AX_FACT_SURFACES.slice(0, 2).map((s) => s.text)).toEqual([STATUSES.aetherix.note, STATUSES.aetherix.note]);
    expect(AX_FACT_SURFACES[2].text).toBe(statusLine("aetherix"));
  });

  it("preserves the same comparison in the machine-readable article", () => {
    const markdown = renderEntryMarkdown(AX_ENTRY);
    expect(markdown).toContain(axFigureMarkdown("readers"));
    for (const surface of AX_FACT_SURFACES) expect(markdown).toContain(surface.text);
  });
});