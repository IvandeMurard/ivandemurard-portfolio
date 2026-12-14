import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MoodProvider } from "@/components/MoodProvider";
import { RoseDock } from "@/components/rose/RoseDock";
import { resetRoseChat, setRoseOpen } from "@/components/rose/roseSession";
import { CARD_PROMPTS, SECTION_PROMPTS, getRosePrompts } from "@/content/rosePrompts";
import { TLDR } from "@/content/aetherixCase";
import { CASE_TLDR } from "@/content/caseTldr";
import { TLDR as ROSE_TLDR } from "@/components/rose/RoseCaseStudy";

// The case opening (hero and TL;DR in one panel) is a deep panel in the case's colour, with its tokens re-scoped to a
// light ink (index.css, .case-opening). Every ink it uses needs 4.5:1 on the panel, in both moods, at both ends of
// its gradient. The Rose dock leaves out its starters while the opening is in view on a screen under 860 px tall.
const css = readFileSync("src/index.css", "utf8");
const duskAt = css.indexOf('[data-mood="dusk"] {');
const blocks = { day: css.slice(0, duskAt), night: css.slice(duskAt) };
const opening = css.slice(css.indexOf("  .case-opening {"), css.indexOf("  .case-opening::before"));

type Rgb = [number, number, number];
const token = (block: string, name: string): Rgb => {
  const m = block.match(new RegExp(`--${name}:\\s*(\\d+(?:\\.\\d+)?)\\s+(\\d+(?:\\.\\d+)?)%\\s+(\\d+(?:\\.\\d+)?)%`));
  if (!m) throw new Error(`--${name} not found`);
  const [h, s, l] = [Number(m[1]), Number(m[2]) / 100, Number(m[3]) / 100];
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
};
const mix = (c: Rgb, w: number, to: number): Rgb => c.map((v) => v * w + to * (1 - w)) as Rgb;
const lum = (c: Rgb) => {
  const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
};
const ratio = (a: Rgb, b: Rgb) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

// The four case studies that open on a deep panel, each in its own colour (Ivan, 12 Dec 2026), and the homepage, in navy.
const CASES = ["aetherix", "rose", "lore", "tacet", "home"] as const;

describe("Case opening: the deep panel", () => {
  it("re-scopes the ink tokens and reads the case's deep colour", () => {
    for (const t of ["heading", "on-surface", "on-surface-variant", "secondary", "on-secondary"]) expect(opening).toMatch(new RegExp(`--${t}:`));
    for (const c of CASES) expect(css).toContain(`.case-opening-${c} { --case-deep: var(--case-deep-${c}); }`);
  });

  for (const [mood, block] of Object.entries(blocks)) for (const c of CASES) {
    it(`keeps 4.5:1 for every ink on the ${c} panel, at both ends of its gradient (${mood})`, () => {
      const deep = token(block, `case-deep-${c}`);
      // The gradient's light end mixes 10% white into the deep colour (approximated in sRGB here, oklab in the CSS).
      for (const ground of [deep, mix(deep, 0.9, 1), mix(deep, 0.7, 0)]) {
        for (const ink of ["heading", "on-surface", "on-surface-variant", "secondary"]) {
          expect(ratio(token(opening, ink), ground), `${ink} on ${c}, ${mood}`).toBeGreaterThanOrEqual(4.5);
        }
      }
      expect(ratio(token(opening, "on-secondary"), token(opening, "secondary"))).toBeGreaterThanOrEqual(4.5);
    });
  }

  it("fills the first screen only on a computer at least 750 px tall, sized on the dock as it stood at the opening", () => {
    expect(css).toContain("@media (min-width: 1024px) and (min-height: 750px) and (hover: hover) and (pointer: fine)");
    expect(css).toContain("var(--rose-dock-opening, var(--rose-dock-reserve, 0px))");
  });
});

const DESKTOP = "(min-width: 768px) and (hover: hover) and (pointer: fine)";
const SHORT = "(max-height: 859px)";
class Seen {
  constructor(private cb: IntersectionObserverCallback) {}
  observe(el: Element) { this.cb([{ isIntersecting: true, target: el } as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
  unobserve() {}
  disconnect() {}
}
const starters = getRosePrompts("/aetherix").filter((p) => !p.booking).slice(0, 2);
const mount = (short: boolean) => {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q === DESKTOP || (short && q === SHORT), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  return render(<MemoryRouter initialEntries={["/aetherix"]}><MoodProvider><RoseDock roseStatus="live" /></MoodProvider></MemoryRouter>);
};

describe("Rose dock at a case opening", () => {
  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", Seen);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    sessionStorage.clear();
    sessionStorage.setItem("rose_welcome", "seen");
    resetRoseChat("site");
    setRoseOpen(false);
    const el = document.createElement("div");
    el.setAttribute("data-case-opening", "");
    document.body.appendChild(el);
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); setRoseOpen(false); document.querySelector("[data-case-opening]")?.remove(); });

  it("under 860 px tall, keeps the field and leaves out the starters while the opening is in view", () => {
    mount(true);
    expect(screen.getByRole("textbox", { name: "Message Rose" }).tagName).toBe("TEXTAREA");
    for (const s of starters) expect(screen.queryByRole("button", { name: s.ariaLabel ?? s.label })).toBeNull();
  });

  it("on a taller screen, keeps the chapter's two starters", () => {
    mount(false);
    for (const s of starters) expect(screen.getByRole("button", { name: s.ariaLabel ?? s.label })).toBeInTheDocument();
  });

  // Section 15: on a phone the opening's TL;DR fills the first screen, so the dock at rest is a round button there.
  const mountPhone = () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q === "(max-width: 767px)", media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
    return render(<MemoryRouter initialEntries={["/aetherix"]}><MoodProvider><RoseDock roseStatus="live" /></MoodProvider></MemoryRouter>);
  };

  it("on a phone, shows Rose as a round button while the opening is in view; a tap opens the dock on its field", () => {
    mountPhone();
    // jsdom applies no Tailwind: the panel, display:none in a browser, is still in its tree, so find the button by its mark.
    const orb = document.querySelector<HTMLButtonElement>("[data-rose-orb]")!;
    expect(orb.getAttribute("aria-label")).toBe("Open Rose");
    expect(orb.className).toContain("h-14 w-14");
    expect(document.querySelector("[data-rose-panel]")?.className).toContain("hidden");
    fireEvent.click(orb);
    expect(screen.getByText("Ivan's contextual agent")).toBeInTheDocument();
    expect(document.querySelector("[data-rose-orb]")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Message Rose" }));
  });

  it("on a phone, with no case opening on the page, keeps the field in its well", () => {
    document.querySelector("[data-case-opening]")?.remove();
    mountPhone();
    expect(document.querySelector("[data-rose-orb]")).toBeNull();
    expect(screen.getByRole("textbox", { name: "Message Rose" }).closest("form")?.className).toContain("rose-well");
  });
});

describe("Case opening: one question per TL;DR card", () => {
  it("gives each Aetherix card its own question, none a repeat of a dock starter", () => {
    const cards = CARD_PROMPTS["/aetherix"];
    expect(Object.keys(cards).sort()).toEqual(TLDR.map(([t]) => t).sort());
    const dock = new Set([...getRosePrompts("/aetherix"), ...Object.values(SECTION_PROMPTS["/aetherix"] ?? {}).flat()].map((q) => q.label));
    for (const q of Object.values(cards)) {
      expect(dock.has(q.label), q.label).toBe(false);
      expect(q.message.startsWith("On Aetherix: ")).toBe(true);
    }
  });

  // Rose, Lore and Tacet open the same way (12 Dec 2026): one question per card, keyed by the card's title.
  for (const [route, cards, prefix] of [
    ["/rose", ROSE_TLDR, "On the Rose case study: "],
    ["/lore", CASE_TLDR.lore, "On Lore: "],
    ["/tacet", CASE_TLDR.tacet, "On Tacet: "],
  ] as const) {
    it(`gives each ${route} card its own question, none a repeat of a dock starter`, () => {
      const asks = CARD_PROMPTS[route];
      expect(Object.keys(asks).sort()).toEqual((cards as readonly (readonly [string, string])[]).map(([t]) => t).sort());
      const dock = new Set([...getRosePrompts(route), ...Object.values(SECTION_PROMPTS[route] ?? {}).flat()].map((q) => q.label));
      for (const q of Object.values(asks)) {
        expect(dock.has(q.label), q.label).toBe(false);
        expect(q.message.startsWith(prefix)).toBe(true);
      }
    });
  }

  it("keeps the WhatsApp mock out of the running-prose type, so its bubbles stay at 13.5 px", () => {
    expect(css).toMatch(/main p:not\([^)]*\):not\(:where\([^)]*\.wa p\)\)/);
  });
});

describe("Tailwind screens", () => {
  it("stay plain min-widths, so max-md: and the other max-* variants exist; laptop: is a variant, not a screen", () => {
    const cfg = readFileSync("tailwind.config.ts", "utf8");
    expect(cfg).not.toMatch(/raw:/);
    expect(cfg).toContain('addVariant("laptop"');
  });
});
