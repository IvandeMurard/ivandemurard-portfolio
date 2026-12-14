import { expect, test } from "./helpers";

// How every page ends (Ivan, 14 Dec 2026): the Contact block, a navy panel, then the footer on light stone (a warm deep
// black at night). /contact, /privacy and a missing page end on the footer alone, which then carries "Send feedback". The homepage keeps the full
// Contact block. The panel's text and the footer's sit on the site's grid, the one of the logo.

const WITH_CONTACT = [
  "/", "/case-studies", "/aetherix", "/rose", "/tacet", "/sonor", "/compass", "/lore", "/anima", "/architecture",
  "/atrium", "/cv", "/journal", "/journal/decision-ledger",
];
const FOOTER_ONLY = ["/contact", "/privacy", "/no-such-page"];

for (const path of WITH_CONTACT) {
  test(`${path} ends on the Contact block, then the footer, with one Send feedback link`, async ({ page }) => {
    await page.goto(path);
    const contact = page.locator("#contact");
    await expect(contact).toHaveCount(1);
    await expect(contact).toHaveAttribute("data-variant", path === "/" ? "full" : "light");
    const order = await page.evaluate(() => {
      const c = document.querySelector("#contact")!;
      const f = document.querySelector("footer")!;
      // Nothing with content between the Contact block and the footer.
      const between = [...document.querySelectorAll("main *, footer")].filter(
        (e) => (c.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) && !c.contains(e)
          && (e.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING) && (e.textContent ?? "").trim() !== "",
      );
      return {
        before: !!(c.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING),
        between: between.map((e) => e.textContent!.trim().slice(0, 40)),
        panel: c.classList.contains("case-opening-home"),
        footerGround: f.classList.contains("footer-ground"),
      };
    });
    expect(order).toEqual({ before: true, between: [], panel: true, footerGround: true });
    await expect(page.getByRole("button", { name: "Send feedback" })).toHaveCount(1);
    await expect(contact.getByRole("button", { name: "Send feedback" })).toHaveCount(1);
  });
}

for (const path of FOOTER_ONLY) {
  test(`${path} ends on the footer alone, which carries Send feedback`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("#contact")).toHaveCount(0);
    await expect(page.getByRole("contentinfo").getByRole("button", { name: "Send feedback" })).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Send feedback" })).toHaveCount(1);
  });
}

test("the footer: sign-off, map of the site, small print, in that order", async ({ page }) => {
  await page.goto("/privacy");
  const footer = page.getByRole("contentinfo");
  const text = (await footer.innerText()).replace(/\s+/g, " ");
  const at = (s: string) => text.indexOf(s);
  expect(at("Thank you for your time.")).toBeGreaterThanOrEqual(0);
  expect(at("Thank you for your time.")).toBeLessThan(at("WORK"));
  expect(at("WORK")).toBeLessThan(at("IVAN"));
  expect(at("IVAN")).toBeLessThan(at("ELSEWHERE"));
  expect(at("ELSEWHERE")).toBeLessThan(at("© "));
  for (const name of ["Case studies", "Field Notes", "Architecture", "About", "Curriculum Vitae", "Contact", "Privacy"])
    await expect(footer.getByRole("navigation", { name: "Footer" }).or(footer).getByRole("link", { name, exact: true }).first()).toBeVisible();
});

test("homepage: the Contact panel follows the Field Notes on their peach, without a passage", async ({ page }) => {
  await page.goto("/");
  const r = await page.evaluate(() => {
    const cards = [...document.querySelectorAll("[data-field-notes] li")];
    const last = Math.max(...cards.map((c) => c.getBoundingClientRect().bottom));
    const panel = document.querySelector("#contact")!.getBoundingClientRect().top;
    const ground = document.querySelector("#contact")!.closest("[data-contact-ground]")!.getAttribute("data-contact-ground");
    return { gap: Math.round(panel - last), ground };
  });
  expect(r.ground).toBe("surface-peach");
  expect(r.gap).toBeGreaterThanOrEqual(48);
  expect(r.gap).toBeLessThanOrEqual(120);
});

for (const width of [1440, 1024, 768, 390]) {
  test(`homepage at ${width} px: the hero, the sections, Contact and the footer start on the logo's line`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const lefts = await page.evaluate(() => {
      const x = (sel: string) => Math.round(document.querySelector(sel)!.getBoundingClientRect().left);
      return {
        logo: x("nav a"), hero: x("[data-hero] header p"), flagship: x("#work p"), selected: x("[data-selected]"),
        notes: x("[data-field-notes] ol"), contact: x("#contact p"), footer: x("footer nav"),
      };
    });
    for (const [k, v] of Object.entries(lefts)) expect(v, k).toBe(lefts.logo);
  });
}
