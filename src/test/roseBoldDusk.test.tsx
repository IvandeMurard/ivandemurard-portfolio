import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { renderRoseMarkdown } from "@/components/rose/roseMarkdown";

// Rose bolds one key phrase per answer. At night that phrase is lamplight gold at 700, so it stands out from the cream
// body text; by day it keeps the body ink at 600 (Ivan, 12 Dec 2026).
const css = readFileSync("src/index.css", "utf8");
const night = css.slice(css.indexOf('[data-mood="dusk"] {'));

type Rgb = [number, number, number];
const token = (block: string, name: string): Rgb => {
  const m = block.match(new RegExp(`--${name}:\\s*(\\d+(?:\\.\\d+)?)\\s+(\\d+(?:\\.\\d+)?)%\\s+(\\d+(?:\\.\\d+)?)%`));
  if (!m) throw new Error(`--${name} not found`);
  const [h, s, l] = [Number(m[1]), Number(m[2]) / 100, Number(m[3]) / 100];
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
};
const lum = (c: Rgb) => {
  const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
};
const ratio = (a: Rgb, b: Rgb) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

describe("Rose's bold phrase at night", () => {
  it("renders with the rose-strong hook", () => {
    const { container } = render(<MemoryRouter>{renderRoseMarkdown("The **key idea** in an answer.")}</MemoryRouter>);
    const strong = container.querySelector("strong");
    expect(strong?.textContent).toBe("key idea");
    expect(strong?.className).toContain("rose-strong");
  });

  it("turns gold at 700 at night only", () => {
    expect(css).toMatch(/\[data-mood="dusk"\] \.rose-strong \{ color: hsl\(var\(--secondary\)\); font-weight: 700; \}/);
    expect(css).not.toMatch(/(^|\n)\s*\.rose-strong\s*\{/);
  });

  it("reads on the dock at night: 7:1 or more, and a different colour from the body text", () => {
    const panel = token(night, "surface-container-lowest");
    const gold = token(night, "secondary");
    const body = token(night, "on-surface");
    expect(ratio(gold, panel)).toBeGreaterThanOrEqual(7);
    expect(ratio(body, gold)).toBeGreaterThan(1.3);
  });
});
