import { FEEDBACK_FIELDS, expect, openFeedback, simulatedPayloads, test } from "./helpers";

// The feedback form, served from 127.0.0.1: the send is simulated, so nothing may reach Formspree.
// Its production twin (feedback-production.spec.ts) checks the payload Formspree would receive, intercepted.

test("feedback, off production: the send is simulated, logged, masked, and no request to Formspree starts", async ({ page, formspreeCalls }) => {
  const logged = simulatedPayloads(page);
  await page.goto("/privacy");
  await openFeedback(page);
  const dialog = page.getByRole("dialog");
  // No name, and no email until a reply is asked for.
  await expect(dialog.getByLabel(/name/i)).toHaveCount(0);
  await expect(dialog.getByLabel("Email", { exact: true })).toHaveCount(0);

  // Under 2 s: refused.
  await dialog.getByLabel("Message").fill("Journey test, never sent. Reach me at judge@example.org");
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Take a moment");

  // A reply asked for: the email is then required, and its format checked.
  await dialog.getByRole("checkbox", { name: "I'd like a reply" }).check();
  await page.waitForTimeout(2100);
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Add your email");
  await dialog.getByLabel("Email", { exact: true }).fill("judge@");
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(dialog.getByRole("alert")).toContainText("looks incomplete");

  // No reply after all: the email goes away with the box.
  await dialog.getByRole("checkbox", { name: "I'd like a reply" }).uncheck();
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(dialog.getByRole("status")).toHaveText("Thank you, your feedback was sent.");
  // The request that must never leave during tests: none was even attempted.
  expect(formspreeCalls, "the form called Formspree from a test host").toEqual([]);

  await expect.poll(() => logged.length).toBe(1);
  const p = logged[0];
  expect(Object.keys(p).sort()).toEqual([...FEEDBACK_FIELDS].sort());
  expect(p).toMatchObject({
    message: "Journey test, never sent. Reach me at [email masked]",
    page: "/privacy",
    env: "local",
    webdriver: true,
    referrer_host: "",
    _human_check: "",
  });
  expect(p.time_to_submit_ms as number).toBeGreaterThanOrEqual(2000);
});

test("feedback by keyboard: Escape returns focus to the link, and the hidden field is not in the accessibility tree", async ({ page }) => {
  await page.goto("/privacy");
  const link = await openFeedback(page);
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("textbox")).toHaveCount(1);
  const tree = await dialog.ariaSnapshot();
  expect(tree).not.toMatch(/Leave this field empty|_human_check/);
  expect(tree).toContain('textbox "Message"');
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(link).toBeFocused();
});

test("feedback: each entry point asks its own question", async ({ page }) => {
  await page.goto("/aetherix");
  await openFeedback(page, { from: page.locator("#contact"), question: "What would you need to see before trying this in a hotel?" });
  await page.keyboard.press("Escape");
  await page.goto("/rose");
  await openFeedback(page, { from: page.locator("#contact"), question: "Did Rose's answers help you understand the work? What was missing?" });
  await page.keyboard.press("Escape");
  await page.goto("/case-studies");
  await openFeedback(page, { from: page.locator("#contact") });
});

test("feedback: a fourth send in the same browser session is refused", async ({ page, formspreeCalls }) => {
  await page.goto("/privacy");
  await page.evaluate(() => sessionStorage.setItem("feedback_sends", "3"));
  await openFeedback(page);
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Message").fill("One too many");
  await page.waitForTimeout(2100);
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(dialog.getByRole("alert")).toContainText("already sent three messages");
  expect(formspreeCalls).toEqual([]);
});

test("the journeys answer any Formspree request themselves: it is recorded, never sent", async ({ page, formspreeCalls }) => {
  await page.goto("/privacy");
  const answer = await page.evaluate(async () => {
    const res = await fetch("https://formspree.io/f/mqaywvpg", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ message: "probe" }),
    });
    return res.json();
  });
  expect(answer).toEqual({ ok: true });
  expect(formspreeCalls).toEqual([{ url: "https://formspree.io/f/mqaywvpg", method: "POST", body: { message: "probe" } }]);
});
