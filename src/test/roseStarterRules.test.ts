import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { CARD_PROMPTS, SECTION_PROMPTS, getRosePrompts } from "@/content/rosePrompts";
import { ARCHITECTURE_SECTIONS, CV_SECTIONS } from "@/content/pageSections";
import { SECTION_INDEX } from "@/content/sectionIndex.generated";

/**
 * Dock starters stay short and plain: a visitor reads them at a glance, before knowing a page's vocabulary.
 * Top-of-page starters ask one why-question that carries the page's claim and one that applies it to the
 * visitor's own case, never a question the top of the page already answers (checked by reading the pages).
 */
const MAX_LABEL = 36;
const JARGON = /\b(?:graders?|baselines?|calibration|canary|regression|thresholds?|tiers?|counterfactual|markdown|curl|api|mcp|arms?|closed loop|declared truth|benchmark|surfaces?|ci|headless|rms|pms|sop|pipeline|ontology)\b/i;

const ROUTES = [
  "/", "/rose", "/aetherix", "/architecture", "/cv", "/atrium", "/journal", "/lore", "/sonor", "/tacet",
  "/compass", "/anima", "/case-studies", "/contact", "/privacy", ...SECTION_INDEX.map((e) => e.path),
];
const all = [
  ...ROUTES.flatMap((r) => getRosePrompts(r).filter((q) => !q.booking).map((q) => [r, q] as const)),
  ...Object.entries(SECTION_PROMPTS).flatMap(([r, m]) => Object.values(m).flat().map((q) => [r, q] as const)),
  ...Object.entries(CARD_PROMPTS).flatMap(([r, m]) => Object.values(m).map((q) => [r, q] as const)),
];

describe("Rose starters, site-wide", () => {
  it("fit in 36 characters, in plain words, without em-dashes", () => {
    for (const [route, q] of all) {
      expect(q.label.length, `${route}: ${q.label}`).toBeLessThanOrEqual(MAX_LABEL);
      expect(q.label, route).not.toMatch(JARGON);
      expect(JSON.stringify(q), route).not.toContain("\u2014");
    }
  });
  it("give every case page its own top-of-page starters", () => {
    const tops = ["/aetherix", "/sonor", "/tacet", "/compass", "/anima", "/lore", "/architecture", "/rose"].map((r) => JSON.stringify(getRosePrompts(r)));
    expect(new Set(tops).size).toBe(tops.length);
  });
  it("key the About page starters to its headings, two each", () => {
    const src = readFileSync("src/pages/Atrium.tsx", "utf8");
    for (const [id, list] of Object.entries(SECTION_PROMPTS["/atrium"])) {
      expect(src, id).toContain(`"${id}"`);
      expect(list).toHaveLength(2);
    }
  });
  it("key the architecture and CV starters to real sections, two each", () => {
    for (const [route, sections] of [["/architecture", ARCHITECTURE_SECTIONS], ["/cv", CV_SECTIONS]] as const) {
      const ids = new Set(sections.map((s) => s.id));
      for (const [id, list] of Object.entries(SECTION_PROMPTS[route])) {
        expect(ids.has(id), `${route}#${id}`).toBe(true);
        expect(list).toHaveLength(2);
      }
    }
  });
});
