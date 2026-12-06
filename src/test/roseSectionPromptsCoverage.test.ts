import { describe, it, expect } from "vitest";
import { SECTION_PROMPTS } from "@/content/rosePrompts";
import { SONOR_NARRATIVE } from "@/content/pageSections";

describe("Compass and Sonor dock starters", () => {
  it("key Sonor starters to real chapter headings", () => {
    const ids = new Set(["hypothesis-heading", "product-heading", ...SONOR_NARRATIVE.map((n) => `${n.id}-heading`)]);
    for (const k of Object.keys(SECTION_PROMPTS["/sonor"])) expect(ids.has(k)).toBe(true);
  });
  it("never use em-dashes", () => {
    for (const route of ["/compass", "/sonor"])
      for (const list of Object.values(SECTION_PROMPTS[route]))
        for (const q of list) expect(JSON.stringify(q)).not.toContain("\u2014");
  });
});
