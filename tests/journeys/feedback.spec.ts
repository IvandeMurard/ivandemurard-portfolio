import { FEEDBACK_FIELDS, expect, openFeedback, simulatedPayloads, test } from "./helpers";

// The footer's feedback form, served from 127.0.0.1: the send is simulated, so nothing may reach Formspree.
// Its production twin (feedback-production.spec.ts) checks the payload Formspree would receive, intercepted.

test("feedback, off production: the send is simulated, logged, and no request to Formspree starts", async ({ page, formspreeCalls }) => {
  const logged = simulatedPayloads(page);
  await page.goto("/privacy");
  await openFeedback(page);
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Leave your email if you'd like a reply")).toBeVisible();

  // Under 2 s: refused.
  await dialog.getByLabel("Message").fill("Journey test, never sent");
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Take a moment");

  // A malformed optional email: refused.
  await dialog.getByLabel("Email (optional)").fill("judge@");
  await page.waitForTimeout(2100);
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(dialog.getByRole("alert")).toContainText("looks incomplete");

  await dialog.getByLabel("Email (optional)").fill("");
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(dialog.getByRole("status")).toHaveText("Thank you, your feedback was sent.");
  // The request that must never leave during tests: none was even attempted.
  expect(formspreeCalls, "the form called Formspree from a test host").toEqual([]);

  await expect.poll(() => logged.length).toBe(1);
  const p = logged[0];
  expect(Object.keys(p).sort()).toEqual([...FEEDBACK_FIELDS].sort());
  expect(p).toMatchObject({
    message: "Journey test, never sent",
    page: "/privacy",
    env: "local",
    webdriver: true,
    client_kind: "likely automated",
    referrer_host: "",
    _human_check: "",
  });
  expect(p.time_to_submit_ms as number).toBeGreaterThanOrEqual(2000);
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
