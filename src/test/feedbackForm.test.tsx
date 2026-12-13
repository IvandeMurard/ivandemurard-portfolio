import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  FORMSPREE_ENDPOINT,
  MAX_SENDS_PER_SESSION,
  SESSION_COUNT_KEY,
  buildPayload,
  checkSubmit,
  classifyClient,
  feedbackEnv,
  isValidEmail,
  referrerHost,
  sendFeedback,
  type FeedbackContext,
} from "@/lib/feedback";
import { FeedbackLink } from "@/components/feedback/FeedbackDialog";

const ctx = (over: Partial<FeedbackContext> = {}): FeedbackContext => ({
  hostname: "ivandemurard.com",
  page: "/rose",
  lang: "en",
  theme: "day",
  ua: "Mozilla/5.0",
  referrer: "https://www.linkedin.com/feed/update/123?utm=x",
  webdriver: false,
  siteVersion: "abc1234",
  timeToSubmitMs: 12_000,
  interacted: true,
  ...over,
});
const input = { message: " Nice work ", name: "", email: "", keepInTouch: false, humanCheck: "" };

describe("feedback: where a message goes", () => {
  it("sends for real only from ivandemurard.com and www.ivandemurard.com", () => {
    expect(feedbackEnv("ivandemurard.com")).toBe("production");
    expect(feedbackEnv("www.ivandemurard.com")).toBe("production");
    expect(feedbackEnv("WWW.IvandeMurard.com")).toBe("production");
    for (const h of ["localhost", "127.0.0.1", "[::1]", "app.localhost"]) expect(feedbackEnv(h)).toBe("local");
    for (const h of ["id-preview--7fa71c6e.lovable.app", "ivandemurard.com.evil.test", "staging.ivandemurard.com"])
      expect(feedbackEnv(h)).toBe("preview");
  });

  it("simulates the send outside production: no request, payload in the console, same success", async () => {
    const fetchImpl = vi.fn();
    const log = vi.fn();
    for (const hostname of ["localhost", "id-preview--x.lovable.app"]) {
      const payload = buildPayload(input, ctx({ hostname }));
      await expect(sendFeedback(payload, { hostname, fetchImpl, log })).resolves.toEqual({ ok: true, simulated: true });
      expect(log).toHaveBeenLastCalledWith(expect.stringContaining("simulated send"), payload);
    }
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("posts JSON to the Formspree endpoint in production", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true });
    const payload = buildPayload(input, ctx());
    await expect(sendFeedback(payload, { hostname: "ivandemurard.com", fetchImpl })).resolves.toEqual({ ok: true, simulated: false });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(FORMSPREE_ENDPOINT);
    expect(init.method).toBe("POST");
    expect(init.headers.Accept).toBe("application/json");
    expect(JSON.parse(init.body)).toEqual(payload);
  });

  it("reports a failed send, and never sends when the hidden field is filled", async () => {
    const failing = vi.fn().mockResolvedValue({ ok: false });
    await expect(sendFeedback(buildPayload(input, ctx()), { hostname: "ivandemurard.com", fetchImpl: failing })).resolves.toEqual({ ok: false });
    const trap = vi.fn();
    const bot = buildPayload({ ...input, humanCheck: "http://spam" }, ctx());
    await expect(sendFeedback(bot, { hostname: "ivandemurard.com", fetchImpl: trap })).resolves.toEqual({ ok: true, simulated: true });
    expect(trap).not.toHaveBeenCalled();
  });
});

describe("feedback: what travels with a message", () => {
  it("keeps the existing fields and adds the qualification fields, nothing personal beyond what was typed", () => {
    const p = buildPayload(input, ctx());
    expect(p).toEqual({
      message: "Nice work",
      page: "/rose",
      lang: "en",
      theme: "day",
      ua: "Mozilla/5.0",
      _human_check: "",
      env: "production",
      site_version: "abc1234",
      webdriver: false,
      time_to_submit_ms: 12_000,
      interacted: true,
      referrer_host: "www.linkedin.com",
      client_kind: "likely human",
    });
    expect(JSON.stringify(p)).not.toContain("feed/update");
  });

  it("adds name and email only when given, and the keep-in-touch consent only with an email", () => {
    const p = buildPayload({ ...input, name: " Ada ", email: " ada@example.org " }, ctx());
    expect(p.name).toBe("Ada");
    expect(p.email).toBe("ada@example.org");
    expect(p.keep_in_touch).toBe(false);
    expect(buildPayload({ ...input, email: "ada@example.org", keepInTouch: true }, ctx()).keep_in_touch).toBe(true);
    expect(buildPayload({ ...input, keepInTouch: true }, ctx())).not.toHaveProperty("keep_in_touch");
  });

  it("keeps only the referrer's host", () => {
    expect(referrerHost("https://news.ycombinator.com/item?id=1#x")).toBe("news.ycombinator.com");
    expect(referrerHost("")).toBe("");
    expect(referrerHost("not a url")).toBe("");
  });

  it("classifies the client", () => {
    expect(classifyClient({ webdriver: true, timeToSubmitMs: 60_000, interacted: true })).toBe("likely automated");
    expect(classifyClient({ webdriver: false, timeToSubmitMs: 2500, interacted: false })).toBe("likely automated");
    expect(classifyClient({ webdriver: false, timeToSubmitMs: 3001, interacted: true })).toBe("likely human");
    expect(classifyClient({ webdriver: false, timeToSubmitMs: 2500, interacted: true })).toBe("unknown");
    expect(classifyClient({ webdriver: false, timeToSubmitMs: 9000, interacted: false })).toBe("unknown");
  });
});

describe("feedback: client-side guards", () => {
  const ok = { timeToSubmitMs: 5000, sentThisSession: 0 };
  it("refuses an empty message, a malformed email, a send under 2 s and a fourth send in the session", () => {
    expect(checkSubmit(input, ok)).toEqual({ ok: true });
    expect(checkSubmit({ ...input, message: "  " }, ok)).toEqual({ ok: false, reason: "empty-message" });
    expect(checkSubmit({ ...input, email: "ada@" }, ok)).toEqual({ ok: false, reason: "invalid-email" });
    expect(checkSubmit({ ...input, email: "ada@example.org" }, ok)).toEqual({ ok: true });
    expect(checkSubmit(input, { ...ok, timeToSubmitMs: 1999 })).toEqual({ ok: false, reason: "too-fast" });
    expect(checkSubmit(input, { ...ok, sentThisSession: MAX_SENDS_PER_SESSION })).toEqual({ ok: false, reason: "session-limit" });
  });
  it("validates email format", () => {
    expect(isValidEmail("a@b.co")).toBe(true);
    for (const bad of ["a@b", "a b@c.d", "@c.d", "a@.", ""]) expect(isValidEmail(bad)).toBe(false);
  });
});

describe("feedback: the footer dialog", () => {
  let now = 1_000_000;
  beforeEach(() => {
    sessionStorage.clear();
    vi.spyOn(Date, "now").mockImplementation(() => now);
    vi.spyOn(console, "info").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  const open = () => {
    render(
      <MemoryRouter>
        <FeedbackLink />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Help improve the portfolio, leave a feedback" }));
  };
  const send = async () => {
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
    });
  };

  it("offers an optional email with the reply line", () => {
    open();
    expect(screen.getByLabelText("Email (optional)")).not.toBeRequired();
    expect(screen.getByText("Leave your email if you'd like a reply")).toBeInTheDocument();
  });

  it("asks for the keep-in-touch consent separately: unticked, usable only once an email is typed", async () => {
    open();
    const consent = screen.getByRole("checkbox", { name: /keep my email in his contacts/ });
    expect(consent).not.toBeChecked();
    expect(consent).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Email (optional)"), { target: { value: "ada@example.org" } });
    expect(consent).toBeEnabled();
    fireEvent.click(consent);
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Hello" } });
    now += 5000;
    await send();
    const payload = vi.mocked(console.info).mock.calls.at(-1)?.[1] as Record<string, unknown>;
    expect(payload).toMatchObject({ email: "ada@example.org", keep_in_touch: true });
  });

  it("refuses a send under 2 s, then simulates it off production and logs the payload", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    open();
    fireEvent.keyDown(screen.getByLabelText("Message"), { key: "a" });
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Clear case studies" } });
    now += 1500;
    await send();
    expect(screen.getByRole("alert")).toHaveTextContent("Take a moment");
    now += 3000;
    await send();
    expect(screen.getByRole("status")).toHaveTextContent("Thank you, your feedback was sent.");
    expect(fetchSpy).not.toHaveBeenCalled();
    const payload = vi.mocked(console.info).mock.calls.at(-1)?.[1] as Record<string, unknown>;
    expect(payload).toMatchObject({ message: "Clear case studies", env: "local", interacted: true, time_to_submit_ms: 4500 });
    expect(sessionStorage.getItem(SESSION_COUNT_KEY)).toBe("1");
  });

  it("flags a malformed email and stops after three sends in the session", async () => {
    open();
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Hello" } });
    fireEvent.change(screen.getByLabelText("Email (optional)"), { target: { value: "ada@" } });
    now += 5000;
    await send();
    expect(screen.getByRole("alert")).toHaveTextContent("looks incomplete");
    expect(screen.getByLabelText("Email (optional)")).toHaveAttribute("aria-invalid", "true");
    sessionStorage.setItem(SESSION_COUNT_KEY, String(MAX_SENDS_PER_SESSION));
    fireEvent.change(screen.getByLabelText("Email (optional)"), { target: { value: "ada@example.org" } });
    await send();
    expect(screen.getByRole("alert")).toHaveTextContent("already sent three messages");
  });
});

describe("feedback: the privacy page says what the form sends", () => {
  it("names Formspree and the signals", () => {
    const privacy = readFileSync("src/pages/Privacy.tsx", "utf8");
    expect(privacy).toContain('id="feedback"');
    expect(privacy).toMatch(/Formspree keeps submissions under its own rules/);
  });
});
