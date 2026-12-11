import { FEEDBACK_FIELDS, expect, openFeedback, simulatedPayloads, test as base } from "./helpers";

// The feedback form as it runs on ivandemurard.com: the browser resolves the production host to the local dist server,
// so the form takes its real-send path. The fixture in helpers.ts intercepts the POST: the payload is checked here and
// Formspree never receives it.
const PORT = Number(process.env.PW_PORT ?? 4173);
const HOST_ARGS = [
  "--host-resolver-rules=MAP ivandemurard.com 127.0.0.1, MAP www.ivandemurard.com 127.0.0.1",
  // The site runs on HTTPS in production; served over plain HTTP here, the origin must count as secure (crypto.randomUUID).
  `--unsafely-treat-insecure-origin-as-secure=http://ivandemurard.com:${PORT}`,
];
// Adds these arguments to the configured launch options (channel, executable) instead of replacing them.
const test = base.extend<object, object>({
  launchOptions: [
    async ({ launchOptions }, use) => use({ ...launchOptions, args: [...(launchOptions.args ?? []), ...HOST_ARGS] }),
    { scope: "worker" },
  ],
});

test("feedback, on the production host: one POST to Formspree, intercepted, with the qualification fields", async ({ page, formspreeCalls }) => {
  const logged = simulatedPayloads(page);
  await page.goto(`http://ivandemurard.com:${PORT}/privacy`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await openFeedback(page);
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Message").pressSequentially("Typed by a journey");
  await dialog.getByLabel("Name (optional)").fill("Journey");
  await dialog.getByLabel("Email (optional)").fill("journey@example.org");
  await page.waitForTimeout(3100);
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(dialog.getByRole("status")).toHaveText("Thank you, your feedback was sent.");

  expect(formspreeCalls).toHaveLength(1);
  const [call] = formspreeCalls;
  expect(call.url).toBe("https://formspree.io/f/mqaywvpg");
  expect(call.method).toBe("POST");
  const body = call.body as Record<string, unknown>;
  expect(Object.keys(body).sort()).toEqual([...FEEDBACK_FIELDS, "name", "email"].sort());
  expect(body).toMatchObject({
    message: "Typed by a journey",
    name: "Journey",
    email: "journey@example.org",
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
