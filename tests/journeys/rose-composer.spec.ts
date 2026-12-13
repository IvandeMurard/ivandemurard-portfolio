import { dockInput, expect, openDock, test } from "./helpers";

// Rose's composer (docs/rose-composer-ux.md): the open field sits in a well that identifies it, its placeholder is readable
// but clearly lighter than typed text, and focus shows on the well. Measured in the browser, in Day and Dusk.

type Rgba = [number, number, number, number];
const parse = (c: string): Rgba => {
  const m = c.match(/[\d.]+/g)!.map(Number);
  return [m[0], m[1], m[2], m[3] ?? 1];
};
/** Paints a colour with alpha over an opaque ground. */
const over = (fg: Rgba, bg: Rgba): Rgba => [0, 1, 2].map((i) => fg[i] * fg[3] + bg[i] * (1 - fg[3])).concat(1) as Rgba;
const lum = ([r, g, b]: Rgba) => {
  const ch = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
};
const ratio = (a: Rgba, b: Rgba) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

for (const mood of ["day", "dusk"] as const) {
  test(`composer, ${mood}: the well is identifiable, the placeholder is not ink, and focus shows`, async ({ page }) => {
    await page.addInitScript(([m]) => { sessionStorage.setItem("rose_welcome", "seen"); localStorage.setItem("mood", m); }, [mood]);
    await page.goto("/cv");
    await openDock(page);
    const field = dockInput(page);
    await field.blur();
    const read = () => field.evaluate((el) => {
      const well = el.closest("form")!;
      let card: Element | null = well.parentElement;
      while (card && getComputedStyle(card).backgroundColor === "rgba(0, 0, 0, 0)") card = card.parentElement;
      return {
        card: getComputedStyle(card!).backgroundColor,
        wellBg: getComputedStyle(well).backgroundColor,
        border: getComputedStyle(well).borderTopColor,
        ink: getComputedStyle(el).color,
        placeholder: getComputedStyle(el, "::placeholder").color,
      };
    });
    // Every themed colour fades over 2.4 s (index.css), and Dusk is applied after load: measure once the colours hold still.
    const settled = async () => {
      let prev = await read();
      for (let i = 0; i < 20; i++) {
        await page.waitForTimeout(250);
        const next = await read();
        if (JSON.stringify(next) === JSON.stringify(prev)) return next;
        prev = next;
      }
      return prev;
    };
    const idle = await settled();
    const card = parse(idle.card);
    const wellBg = over(parse(idle.wellBg), card);
    // WCAG 1.4.11: what identifies the field stands at 3:1 against its surroundings.
    expect(ratio(over(parse(idle.border), card), card), "well border on the card").toBeGreaterThanOrEqual(3);
    const ph = over(parse(idle.placeholder), wellBg);
    expect(ratio(ph, wellBg), "placeholder on the well").toBeGreaterThanOrEqual(4.5);
    expect(ratio(ph, parse(idle.ink)), "placeholder apart from typed text").toBeGreaterThanOrEqual(1.8);

    await field.focus();
    await expect.poll(async () => (await read()).border).not.toBe(idle.border);
    const focused = await settled();
    expect(ratio(over(parse(focused.border), wellBg), wellBg), "focus border on the well").toBeGreaterThanOrEqual(3);
  });
}

test("composer: when the field grows, the send button stays on the last line", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("rose_welcome", "seen"));
  await page.goto("/cv");
  await openDock(page);
  await dockInput(page).fill("Je cherche des données sur les commerces parisiens : d'où viennent les chiffres de Compass, et de quand datent-ils ? ".repeat(2));
  const send = page.getByRole("button", { name: "Send message to Rose" });
  const [f, s] = await Promise.all([dockInput(page).boundingBox(), send.boundingBox()]);
  expect(f!.height).toBeGreaterThan(s!.height);
  expect(Math.abs(f!.y + f!.height - (s!.y + s!.height))).toBeLessThanOrEqual(8);
});

// On a computer the resting dock is the composer (section 8): the field in its well with the page's starters, and the page
// still ends clear of it. "–" minimises it to the bar for the tab. A phone (section 14, Ivan's decision of 12 Dec 2026,
// replacing "phones keep the bar") shows the field in its well, one line, and the two starters once the page is still.
test("composer at rest: the well and two starters on a computer, the well on a phone; the page ends clear of it", async ({ page }, info) => {
  await page.addInitScript(() => sessionStorage.setItem("rose_welcome", "seen"));
  await page.goto("/cv");
  const dock = page.locator("[data-rose-dock]");
  if (info.project.name.startsWith("phone")) {
    await expect(dock.locator("form.rose-well")).toHaveCount(1);
    await expect(dock.locator(".rose-bar")).toHaveCount(0);
    await expect(dock.locator("button", { hasText: "→" })).toHaveCount(2, { timeout: 5000 });
    return;
  }
  await expect(dock.locator("form.rose-well")).toHaveCount(1);
  await expect(dock.locator("button", { hasText: "→" })).toHaveCount(2);
  // The end of the page sits above the composer, not under it.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(300);
  const last = page.locator("footer a").last();
  const [l, d] = await Promise.all([last.boundingBox(), dock.boundingBox()]);
  expect(l!.y + l!.height).toBeLessThanOrEqual(d!.y);

  await page.getByRole("button", { name: "Minimise Rose to the bar" }).click();
  await expect(dock.locator(".rose-bar")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Show Rose's suggestions" })).toBeFocused();
  await page.reload();
  await expect(dock.locator(".rose-bar")).toHaveCount(1);
  await page.getByRole("button", { name: "Show Rose's suggestions" }).click();
  await expect(dock.locator("form.rose-well")).toHaveCount(1);
  await expect(dockInput(page)).toBeFocused();
});
