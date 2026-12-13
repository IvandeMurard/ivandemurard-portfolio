import { FEEDBACK_FIELDS, expect, openFeedback, simulatedPayloads, test as base } from "./helpers";

// The feedback form as it runs on ivandemurard.com. Requests to https://ivandemurard.com are answered from the local dist
// server (page.route, so nothing reaches the real site), which gives the page the production host over HTTPS, a secure
// context in every Chromium build. The form takes its real-send path; the fixture in helpers.ts intercepts the POST:
// the payload is checked here and Formspree never receives it.
const PORT = Number(process.env.PW_PORT ?? 4173);
const PRODUCTION = /^https:\/\/(www\.)?ivandemurard\.com\//;

// Backstop for what page.route does not see (preconnects, the favicon): the browser resolves the production hosts to
// this machine, so no connection reaches the real site. Added to the configured launch options, not replacing them.
const test = base.extend<object, object>({
  launchOptions: [
    async ({ launchOptions }, use) =>
      use({
        ...launchOptions,
        args: [...(launchOptions.args ?? []), "--host-resolver-rules=MAP ivandemurard.com 127.0.0.1, MAP www.ivandemurard.com 127.0.0.1"],
      }),
    { scope: "worker" },
  ],
});

test.beforeEach(async ({ page }) => {
  await page.context().route(PRODUCTION, async (route) => {
    const url = new URL(route.request().url());
    const response = await route.fetch({ url: `http://127.0.0.1:${PORT}${url.pathname}${url.search}` });
    await route.fulfill({ response });
  });
});

test("feedback, on the production host: one POST to Formspree, intercepted, with the qualification fields", async ({ page, formspreeCalls }) => {
  const logged = simulatedPayloads(page);
  await page.goto("https://ivandemurard.com/privacy");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await openFeedback(page);
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Message").pressSequentially("Typed by a journey");
  await dialog.getByLabel("Name (optional)").fill("Journey");
  await dialog.getByLabel("Email (optional)").fill("journey@example.org");
  await dialog.getByRole("checkbox", { name: /keep my email in his contacts/ }).check();
  await page.waitForTimeout(3100);
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(dialog.getByRole("status")).toHaveText("Thank you, your feedback was sent.");

  expect(formspreeCalls).toHaveLength(1);
  const [call] = formspreeCalls;
  expect(call.url).toBe("https://formspree.io/f/mqaywvpg");
  expect(call.method).toBe("POST");
  const body = call.body as Record<string, unknown>;
  expect(Object.keys(body).sort()).toEqual([...FEEDBACK_FIELDS, "name", "email", "keep_in_touch"].sort());
  expect(body).toMatchObject({
    message: "Typed by a journey",
    name: "Journey",
    email: "journey@example.org",
    keep_in_touch: true,
    page: "/privacy",
    env: "production",
    webdriver: true,
    interacted: true,
    client_kind: "likely automated",
    referrer_host: "",
    _human_check: "",
  });
  expect(typeof body.site_version).toBe("string");
  expect(body.site_version).not.toBe("");
  expect(body.time_to_submit_ms as number).toBeGreaterThan(3000);
  expect(logged).toEqual([]);
});
