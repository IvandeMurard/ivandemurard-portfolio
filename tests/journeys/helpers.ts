import { test as base, expect, type Locator, type Page } from "@playwright/test";

/** Requests to the backend (Rose's chat and event log): the journeys never call a model or log an event. */
const BACKEND = /supabase\.co|\/functions\/v1\//;

/** Formspree, where the footer's feedback form posts. No journey may ever reach it: a test once sent a real message. */
export const FORMSPREE = /(^|\.)formspree\.io$/;
const isFormspree = (url: string) => {
  try {
    return FORMSPREE.test(new URL(url).hostname);
  } catch {
    return false;
  }
};

/** A request to Formspree that the journeys intercepted: its URL and its parsed JSON body. It never left the machine. */
export type FormspreeCall = { url: string; method: string; body: unknown };

export const test = base.extend<{ backendCalls: string[]; formspreeCalls: FormspreeCall[] }>({
  backendCalls: async ({}, use) => {
    await use([]);
  },
  formspreeCalls: async ({}, use) => {
    await use([]);
  },
  // Service workers could fetch around page.route: the journeys block them.
  serviceWorkers: "block",
  // Every test starts with the backend and Formspree intercepted at the context level (every page and popup).
  // Backend calls are listed in backendCalls; Formspree requests are answered locally and listed with their payload in
  // formspreeCalls. After the test, any Formspree request the browser started that the route did not catch fails it.
  page: async ({ page, backendCalls, formspreeCalls }, use) => {
    const context = page.context();
    const seen: string[] = [];
    context.on("request", (req) => {
      if (isFormspree(req.url())) seen.push(req.url());
    });
    await context.route(BACKEND, (route) => {
      backendCalls.push(route.request().url());
      return route.fulfill({ status: 204, body: "" });
    });
    await context.route((url) => isFormspree(url.href), (route) => {
      const req = route.request();
      let body: unknown = req.postData();
      try {
        body = req.postDataJSON();
      } catch {
        // not JSON: keep the raw text
      }
      formspreeCalls.push({ url: req.url(), method: req.method(), body });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
    });
    await use(page);
    expect(seen.length, `Formspree requests seen by the browser but not intercepted: ${seen.join(", ")}`).toBe(
      formspreeCalls.length,
    );
  },
});
export { expect };

/** The dock's message field, once the dock is open. */
export const dockInput = (page: Page): Locator => page.getByRole("textbox", { name: "Message Rose" });

/** Opens the dock with Ctrl+K (works from anywhere except a text field). */
export const openDock = async (page: Page) => {
  await page.keyboard.press("Control+k");
  await expect(dockInput(page)).toBeVisible();
};

/** The header's record (a switch named "Play the record" / "Stop the record"); only the visible one of the two is matched. */
export const record = (page: Page): Locator => page.getByRole("switch", { name: /the record$/ });

/** The header's Day/Dusk button (the Paris clock). */
export const moodToggle = (page: Page): Locator => page.getByRole("button", { name: /Switch to (Dusk|Day) mode/ });

/** Scrolls an element to the upper third of the viewport, clear of the dock that overlays the bottom. */
export const scrollClearOfDock = (el: Locator) =>
  el.evaluate((node) => {
    const top = node.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, Math.max(0, top - window.innerHeight * 0.25));
  });

/** No horizontal scroll: the page is never wider than the viewport. */
export const expectNoHorizontalScroll = async (page: Page) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "horizontal overflow in px").toBeLessThanOrEqual(0);
};

/** Opens the feedback dialog from a "Send feedback" link (the footer's by default) and waits for its question. */
export const openFeedback = async (
  page: Page,
  { from = page.getByRole("contentinfo"), question = "What was unclear, missing, or worth discussing?" }: { from?: Locator; question?: string } = {},
) => {
  const link = from.getByRole("button", { name: "Send feedback" });
  await scrollClearOfDock(link);
  await link.click();
  await expect(page.getByRole("dialog", { name: question })).toBeVisible();
  return link;
};

/** Payloads the form logged instead of sending (the simulated send off production). */
export const simulatedPayloads = (page: Page): Record<string, unknown>[] => {
  const found: Record<string, unknown>[] = [];
  page.on("console", async (msg) => {
    if (!msg.text().includes("[feedback] simulated send")) return;
    const args = msg.args();
    if (args.length > 1) found.push((await args[1].jsonValue()) as Record<string, unknown>);
  });
  return found;
};

/** Every field of a message sent without a reply: the message, its context and the anti-spam signals. */
export const FEEDBACK_FIELDS = [
  "message", "page", "referrer_host", "site_version", "env", "_human_check", "webdriver", "time_to_submit_ms",
];
