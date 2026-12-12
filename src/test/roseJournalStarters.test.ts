import { describe, it, expect } from "vitest";
import { SECTION_PROMPTS, getRosePrompts } from "@/content/rosePrompts";
import { SECTION_INDEX } from "@/content/sectionIndex.generated";

const notes = Object.keys(SECTION_PROMPTS).filter((route) => route.startsWith("/journal/"));

describe("Field Note dock starters", () => {
  it("key every starter to a real section of its note", () => {
    expect(notes.length).toBeGreaterThan(0);
    for (const route of notes) {
      const entry = SECTION_INDEX.find((e) => e.path === route);
      expect(entry, route).toBeDefined();
      const ids = new Set(entry!.sections.map((s) => s.id));
      for (const id of Object.keys(SECTION_PROMPTS[route])) expect(ids.has(id), `${route}#${id}`).toBe(true);
    }
  });
  it("offer two starters per section, without em-dashes", () => {
    for (const route of notes)
      for (const list of Object.values(SECTION_PROMPTS[route])) {
        expect(list).toHaveLength(2);
        for (const q of list) expect(JSON.stringify(q)).not.toContain("—");
      }
  });
  it("leave utility sections on the note's route starters", () => {
    expect(getRosePrompts("/journal/decision-ledger", "apply-this-to-your-project")).toEqual(getRosePrompts("/journal/decision-ledger"));
  });
});
