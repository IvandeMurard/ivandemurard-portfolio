import { describe, it, expect } from "vitest";
import { SECTION_PROMPTS, getRosePrompts } from "@/content/rosePrompts";
import { SECTION_INDEX } from "@/content/sectionIndex.generated";

/** Starters stay short and plain: a visitor reads them at a glance, before knowing the note's vocabulary. */
const MAX_LABEL = 36;
const JARGON = /\b(?:grader|baseline|calibrat|canary|regression|threshold|tier|counterfactual|markdown|curl|api|mcp|arm|closed loop|declared truth|benchmark|surface)/i;

const notes = Object.keys(SECTION_PROMPTS).filter((route) => route.startsWith("/journal/"));

/**
 * Content sections per note. FAQ, sources, checklist, closing note and apply sections keep the note's route starters,
 * and so does the three-readers note's folded timeline, too short to ever be the section in view.
 */
const CONTENT_SECTIONS: Record<string, number> = {
  "/journal/decision-ledger": 5,
  "/journal/agent-boundaries-aetherix": 6,
  "/journal/harnesses-graders-closed-loops": 13,
  "/journal/whose-truth-is-the-ground-truth": 6,
  "/journal/one-text-three-readers": 7,
};

describe("Field Note dock starters", () => {
  it("cover the content sections of every Field Note", () => {
    expect(notes.sort()).toEqual(SECTION_INDEX.map((e) => e.path).sort());
    for (const [route, count] of Object.entries(CONTENT_SECTIONS)) expect(Object.keys(SECTION_PROMPTS[route]), route).toHaveLength(count);
  });
  it("key every starter to a real section of its note", () => {
    for (const route of notes) {
      const ids = new Set(SECTION_INDEX.find((e) => e.path === route)!.sections.map((s) => s.id));
      for (const id of Object.keys(SECTION_PROMPTS[route])) expect(ids.has(id), `${route}#${id}`).toBe(true);
    }
  });
  it("offer two short, plain starters per section, without em-dashes", () => {
    for (const route of notes)
      for (const list of Object.values(SECTION_PROMPTS[route])) {
        expect(list).toHaveLength(2);
        for (const q of list) {
          expect(JSON.stringify(q)).not.toContain("—");
          expect(q.label.length, q.label).toBeLessThanOrEqual(MAX_LABEL);
          expect(q.label, q.label).not.toMatch(JARGON);
        }
      }
  });
  it("give every note its own short, plain top-of-page starters", () => {
    const fallback = getRosePrompts("/journal/a-future-note");
    for (const route of notes) {
      expect(getRosePrompts(route), route).not.toEqual(fallback);
      for (const q of getRosePrompts(route)) {
        expect(q.label.length, q.label).toBeLessThanOrEqual(MAX_LABEL);
        expect(q.label, q.label).not.toMatch(JARGON);
      }
    }
  });
  it("leave utility sections on the note's route starters", () => {
    expect(getRosePrompts("/journal/decision-ledger", "apply-this-to-your-project")).toEqual(getRosePrompts("/journal/decision-ledger"));
    expect(getRosePrompts("/journal/whose-truth-is-the-ground-truth", "8-faq")).toEqual(getRosePrompts("/journal/whose-truth-is-the-ground-truth"));
  });
});
