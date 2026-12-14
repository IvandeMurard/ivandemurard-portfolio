import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

// The footer's ground (Ivan, 14 Dec 2026): light stone by day, a warm deep black at night. Its inks keep 4.5:1 on it.
const css = readFileSync("src/index.css", "utf8");
const duskAt = css.indexOf('[data-mood="dusk"] {');
const blocks = { day: css.slice(0, duskAt), night: css.slice(duskAt) };

type Rgb = [number, number, number];
const token = (block: string, name: string): Rgb => {
  const alias = block.match(new RegExp(`--${name}:\\s*var\\(--([a-z-]+)\\)`));
  if (alias) return token(block, alias[1]);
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

describe("The footer's ground", () => {
  it("is light stone by day and a warm deep black at night", () => {
    expect(blocks.day).toContain("--footer-ground: var(--surface-stone);");
    expect(blocks.night).toMatch(/--footer-ground: 30 10% 4%;/);
    expect(css).toContain(".footer-ground { background-color: hsl(var(--footer-ground)); }");
  });

  for (const [mood, block] of Object.entries(blocks)) {
    it(`keeps 4.5:1 for every ink of the footer (${mood})`, () => {
      const ground = token(block, "footer-ground");
      for (const ink of ["heading", "primary", "on-surface-variant", "secondary"]) {
        expect(ratio(token(block, ink), ground), `${ink}, ${mood}`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
