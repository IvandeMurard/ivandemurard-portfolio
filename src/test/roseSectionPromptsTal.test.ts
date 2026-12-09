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
