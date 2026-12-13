import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SECTION_PROMPTS } from "@/content/rosePrompts";

const pages = { "/tacet": "Tacet", "/anima": "Anima", "/lore": "Lore" } as const;

describe("Tacet, Anima and Lore dock starters", () => {
  for (const [route, file] of Object.entries(pages)) {
    it(`${route} keys match real chapter headings`, () => {
      const src = readFileSync(`src/pages/${file}.tsx`, "utf8");
      for (const k of Object.keys(SECTION_PROMPTS[route])) expect(src).toContain(`id="${k}"`);
    });
    it(`${route} has two starters per chapter and no em-dashes`, () => {
      for (const list of Object.values(SECTION_PROMPTS[route])) {
        expect(list).toHaveLength(2);
        expect(JSON.stringify(list)).not.toContain("\u2014");
      }
    });
  }
  it("never calls Anima a digital twin", () => {
    expect(JSON.stringify(SECTION_PROMPTS["/anima"]).toLowerCase()).not.toContain("digital twin");
  });
});

// The dock follows the h2[id] above the reading line: an h2 without an id is invisible to it, and the previous
// section's starters stay on screen while the reader is in another section. Every chapter heading carries an id.
describe("case-page chapter headings are visible to the dock", () => {
  // The Lore project-info label sits above the first chapter, where the dock shows the page's own starters.
  const allowed = new Set(["Project Info"]);
  for (const file of ["Tacet", "Sonor", "Lore", "Anima", "Compass", "Atrium"]) {
    it(`${file}: every h2 has an id`, () => {
      const src = readFileSync(`src/pages/${file}.tsx`, "utf8");
      for (const m of src.matchAll(/<h2\b[^>]*>\s*([^<{]*)/g)) {
        if (allowed.has(m[1].trim())) continue;
        expect(m[0], `${file}: "${m[1].trim()}"`).toContain("id=");
      }
    });
  }
});
