import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { render } from "@testing-library/react";
import { LayerStack } from "../components/journal/LayerStack";
import { HARNESSES_ENTRY } from "../content/journalHarnesses";
import { layerStepId } from "../content/layerSteps";

const block = HARNESSES_ENTRY.body.find((b) => b.kind === "pyramid");
const layers = block && block.kind === "pyramid" ? block.layers : [];
const source = readFileSync("src/components/journal/LayerStack.tsx", "utf8");
const dock = readFileSync("src/components/rose/RoseDock.tsx", "utf8");
const entry = readFileSync("src/pages/JournalEntry.tsx", "utf8");

describe("The evaluation note's layer stack", () => {
  it("replaces the click-to-open pyramid in the note's body", () => {
    expect(layers).toHaveLength(6);
    expect(entry).toMatch(/block\.kind === "pyramid"[\s\S]{0,600}<LayerStack layers=\{block\.layers\} \/>/);
  });

  it("reads from the top of the page down, every layer open in the static version, each one a section the dock follows", () => {
    const { container } = render(<LayerStack layers={layers} />);
    const steps = Array.from(container.querySelectorAll<HTMLElement>("[data-rose-section]"));
    expect(steps.map((s) => s.dataset.roseSection)).toEqual(layers.map((l) => layerStepId(l.level)));
    for (const s of steps) expect(s.id).toBe(s.dataset.roseSection);
    expect(steps[0].textContent).toContain("Trust KPI ablation");
    expect(steps[5].textContent).toContain("Case set and failure definitions");
    for (const l of layers) {
      expect(container.textContent).toContain(l.detail!);
      expect(container.textContent).toContain(l.product!);
    }
    expect(container.querySelector("[data-rose-section-end]")).not.toBeNull();
  });

  it("keeps text at 13 px or more, the drawing out of the accessibility tree, no italic, no dashes, no signal colours", () => {
    expect(source).not.toMatch(/text-(?:xs|\[(?:1[0-2]|[0-9])px\])/);
    expect(source).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(source).not.toMatch(/(?<![-\w])italic\b/);
    expect(source).not.toMatch(/strokeDasharray|stroke-dasharray/);
    expect(source).not.toMatch(/signal-(?:go|warn|stop)/);
  });

  it("pins only on a large screen with motion allowed", () => {
    expect(source).toContain("(min-width: 1024px) and (min-height: 760px) and (prefers-reduced-motion: no-preference)");
  });

  it("is followed by the dock: figure steps and the end marker count as sections", () => {
    expect(dock).toContain('main h2[id], main [data-rose-section], main [data-rose-section-end]');
  });
});
