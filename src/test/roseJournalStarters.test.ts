/** Length and plain-words rules for every starter live in roseStarterRules.test.ts. */
import { describe, it, expect } from "vitest";
import { SECTION_PROMPTS, getRosePrompts } from "@/content/rosePrompts";
import { SECTION_INDEX } from "@/content/sectionIndex.generated";
import { HARNESSES_ENTRY } from "@/content/journalHarnesses";
import { layerStepId } from "@/content/layerSteps";

const notes = Object.keys(SECTION_PROMPTS).filter((route) => route.startsWith("/journal/"));

/** The evaluation note's figure steps: each layer of its pyramid is a section the dock follows (LayerStack). */
const pyramid = HARNESSES_ENTRY.body.find((b) => b.kind === "pyramid");
const FIGURE_STEPS: Record<string, string[]> = {
  "/journal/harnesses-graders-closed-loops": pyramid && pyramid.kind === "pyramid" ? pyramid.layers.map((l) => layerStepId(l.level)) : [],
};

/**
 * Content sections per note, figure steps included. FAQ, sources, checklist, closing note and apply sections keep the note's route starters,
 * and so does the three-readers note's folded timeline, too short to ever be the section in view.
 */
const CONTENT_SECTIONS: Record<string, number> = {
  "/journal/decision-ledger": 5,
  "/journal/agent-boundaries-aetherix": 6,
  "/journal/harnesses-graders-closed-loops": 13 + 6,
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
      const ids = new Set([...SECTION_INDEX.find((e) => e.path === route)!.sections.map((s) => s.id), ...(FIGURE_STEPS[route] ?? [])]);
      for (const id of Object.keys(SECTION_PROMPTS[route])) expect(ids.has(id), `${route}#${id}`).toBe(true);
    }
  });
  it("offer two starters per section, without em-dashes", () => {
    for (const route of notes)
      for (const list of Object.values(SECTION_PROMPTS[route])) {
        expect(list).toHaveLength(2);
        for (const q of list) expect(JSON.stringify(q)).not.toContain("\u2014");
      }
  });
  it("give every note its own top-of-page starters", () => {
    const fallback = getRosePrompts("/journal/a-future-note");
    for (const route of notes) expect(getRosePrompts(route), route).not.toEqual(fallback);
  });
  it("key the evaluation note's pyramid layers, from the base up", () => {
    expect(FIGURE_STEPS["/journal/harnesses-graders-closed-loops"]).toHaveLength(6);
    for (const id of FIGURE_STEPS["/journal/harnesses-graders-closed-loops"]) expect(SECTION_PROMPTS["/journal/harnesses-graders-closed-loops"][id], id).toHaveLength(2);
  });
  it("leave utility sections on the note's route starters", () => {
    expect(getRosePrompts("/journal/decision-ledger", "apply-this-to-your-project")).toEqual(getRosePrompts("/journal/decision-ledger"));
    expect(getRosePrompts("/journal/whose-truth-is-the-ground-truth", "8-faq")).toEqual(getRosePrompts("/journal/whose-truth-is-the-ground-truth"));
  });
});
