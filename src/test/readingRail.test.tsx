import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { ReactElement } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { MoodProvider } from "@/components/MoodProvider";
import { AmbienceProvider } from "@/components/AmbienceProvider";
import { ListenProvider } from "@/components/listen/ListenProvider";
import Atherix from "@/pages/Atherix";
import { RoseCaseStudy, LEGEND_NOTE } from "@/components/rose/RoseCaseStudy";

// After the opening, the long case studies go straight to chapter one: the status legend is a key in the rail, under
// the chapters (and in the phone's "On this page" list), the compass is small beside "On this page", and on /rose the
// Listen row lives in the opening only, the method note closing the chapters (Ivan, 12 Dec 2026).
class NoopObserver { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", NoopObserver);
  vi.stubGlobal("ResizeObserver", NoopObserver);
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const mount = (path: string, el: ReactElement) =>
  render(
    <TooltipProvider><MoodProvider><AmbienceProvider>
      <MemoryRouter initialEntries={[path]}><ListenProvider><Routes><Route path={path} element={el} /></Routes></ListenProvider></MemoryRouter>
    </AmbienceProvider></MoodProvider></TooltipProvider>,
  );

const pages: [string, ReactElement][] = [["/rose", <RoseCaseStudy reduced />], ["/aetherix", <Atherix />]];

describe("The reading rail of a long case study", () => {
  for (const [path, el] of pages) {
    it(`${path}: the legend is a key in the rail and in the phone list, not a block before the chapters`, () => {
      const { container } = mount(path, el);
      const keys = [...container.querySelectorAll("[data-legend-key]")];
      expect(keys.length, "one in the rail, one in the phone list").toBe(2);
      expect(keys.some((k) => k.closest("aside"))).toBe(true);
      expect(keys.some((k) => k.closest("details"))).toBe(true);
      for (const k of keys) expect([...k.querySelectorAll("dt")].map((d) => d.textContent?.replace(/^\S+\s/, ""))).toEqual(["Built", "Validation", "Design"]);
      const opening = container.querySelector("[data-case-opening]")!;
      const firstChapter = container.querySelector("section[data-ch]")!;
      for (const dl of container.querySelectorAll("dl")) {
        if (dl.closest("[data-legend-key]") || dl.closest("[data-case-opening]")) continue;
        const between = opening.compareDocumentPosition(dl) & Node.DOCUMENT_POSITION_FOLLOWING && dl.compareDocumentPosition(firstChapter) & Node.DOCUMENT_POSITION_FOLLOWING;
        expect(between, "no legend list between the opening and chapter one").toBeFalsy();
      }
    });
  }

  it("/rose: no Listen line in the rail, and the method note closes the chapters", () => {
    const { container } = mount("/rose", <RoseCaseStudy reduced />);
    const rail = container.querySelector("aside")!;
    expect(rail.querySelector("button"), "no Listen button in the rail").toBeNull();
    expect(container.querySelectorAll('[data-listen-summary="rose"]').length).toBe(1);
    const note = container.querySelector("[data-legend-note]")!;
    expect(note.textContent).toContain(LEGEND_NOTE.after);
    const chapters = [...container.querySelectorAll("section[data-ch]")];
    expect(chapters.at(-1)!.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
