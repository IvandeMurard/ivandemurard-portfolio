import { expect, test } from "./helpers";

// How every page ends (Ivan, 14 Dec 2026): the Contact block, then the footer in the same navy. /contact, /privacy and a
// missing page end on the footer alone, which then carries "Send feedback". The homepage keeps the full Contact block.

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
        footerNavy: f.classList.contains("section-inverse"),
      };
    });
    expect(order).toEqual({ before: true, between: [], footerNavy: true });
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

test("homepage: Field Notes and Contact read as consecutive (about 220 px from the last card to 04 · Contact)", async ({ page }) => {
  await page.goto("/");
  const gap = await page.evaluate(() => {
    const cards = [...document.querySelectorAll("[data-field-notes] li")];
    const last = Math.max(...cards.map((c) => c.getBoundingClientRect().bottom));
    const kicker = document.querySelector("#contact p")!.getBoundingClientRect().top;
    return Math.round(kicker - last);
  });
  expect(gap).toBeGreaterThan(160);
  expect(gap).toBeLessThanOrEqual(260);
});
