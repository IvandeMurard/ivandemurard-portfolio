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
  feedbackEnv,
  isValidEmail,
  referrerHost,
  sendFeedback,
  type FeedbackContext,
} from "@/lib/feedback";
import { FEEDBACK } from "@/content/feedback";
import { FeedbackLink } from "@/components/feedback/FeedbackDialog";

const ctx = (over: Partial<FeedbackContext> = {}): FeedbackContext => ({
  hostname: "ivandemurard.com",
  page: "/rose",
  referrer: "https://www.linkedin.com/feed/update/123?utm=x",
  webdriver: false,
  siteVersion: "abc1234",
  timeToSubmitMs: 12_000,
  ...over,
});
const input = { message: " Nice work ", wantsReply: false, email: "", keepInTouch: false, humanCheck: "" };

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
  it("sends the message with context and anti-spam signals only: no browser, theme, language or typing signals", () => {
    const p = buildPayload(input, ctx());
    expect(p).toEqual({
      message: "Nice work",
      page: "/rose",
      referrer_host: "www.linkedin.com",
      site_version: "abc1234",
      env: "production",
      _human_check: "",
      webdriver: false,
      time_to_submit_ms: 12_000,
    });
    expect(JSON.stringify(p)).not.toContain("feed/update");
  });

  it("masks personal details in the message before it leaves, the way Rose masks stored questions", () => {
    const p = buildPayload({ ...input, message: "Write to jane.doe@example.com or call +33 6 12 34 56 78" }, ctx());
    expect(p.message).toBe("Write to [email masked] or call [phone masked]");
  });

  it("sends the email, unmasked, and the keep-in-touch answer only when a reply was asked for", () => {
    const reply = { ...input, wantsReply: true, email: " ada@example.org " };
    expect(buildPayload(reply, ctx())).toMatchObject({ email: "ada@example.org", keep_in_touch: false });
    expect(buildPayload({ ...reply, keepInTouch: true }, ctx()).keep_in_touch).toBe(true);
    const noReply = buildPayload({ ...reply, wantsReply: false, keepInTouch: true }, ctx());
    expect(noReply).not.toHaveProperty("email");
    expect(noReply).not.toHaveProperty("keep_in_touch");
  });

  it("keeps only the referrer's host", () => {
    expect(referrerHost("https://news.ycombinator.com/item?id=1#x")).toBe("news.ycombinator.com");
    expect(referrerHost("")).toBe("");
    expect(referrerHost("not a url")).toBe("");
  });
});

describe("feedback: client-side guards", () => {
  const ok = { timeToSubmitMs: 5000, sentThisSession: 0 };
  const reply = { ...input, wantsReply: true };
  it("refuses an empty message, a missing or malformed reply email, a send under 2 s and a fourth send", () => {
    expect(checkSubmit(input, ok)).toEqual({ ok: true });
    expect(checkSubmit({ ...input, message: "  " }, ok)).toEqual({ ok: false, reason: "empty-message" });
    expect(checkSubmit(reply, ok)).toEqual({ ok: false, reason: "missing-email" });
    expect(checkSubmit({ ...reply, email: "ada@" }, ok)).toEqual({ ok: false, reason: "invalid-email" });
    expect(checkSubmit({ ...reply, email: "ada@example.org" }, ok)).toEqual({ ok: true });
    expect(checkSubmit({ ...input, email: "ada@" }, ok)).toEqual({ ok: true });
    expect(checkSubmit(input, { ...ok, timeToSubmitMs: 1999 })).toEqual({ ok: false, reason: "too-fast" });
    expect(checkSubmit(input, { ...ok, sentThisSession: MAX_SENDS_PER_SESSION })).toEqual({ ok: false, reason: "session-limit" });
  });
  it("validates email format", () => {
    expect(isValidEmail("a@b.co")).toBe(true);
    for (const bad of ["a@b", "a b@c.d", "@c.d", "a@.", ""]) expect(isValidEmail(bad)).toBe(false);
  });
});

describe("feedback: the dialog", () => {
  let now = 1_000_000;
  beforeEach(() => {
    sessionStorage.clear();
    vi.spyOn(Date, "now").mockImplementation(() => now);
    vi.spyOn(console, "info").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  const open = (prompt?: "general" | "aetherix" | "rose") => {
    render(
      <MemoryRouter>
        <FeedbackLink prompt={prompt} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Send feedback" }));
  };
  const send = async () => {
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
    });
  };
  const lastPayload = () => vi.mocked(console.info).mock.calls.at(-1)?.[1] as Record<string, unknown>;

  it.each([
    [undefined, FEEDBACK.prompts.general],
    ["aetherix", FEEDBACK.prompts.aetherix],
    ["rose", FEEDBACK.prompts.rose],
  ] as const)("asks the question of its entry point (%s)", (prompt, question) => {
    open(prompt);
    expect(screen.getByRole("dialog", { name: question })).toBeInTheDocument();
  });

  it("asks for no name, and shows the email only after \"I'd like a reply\"", () => {
    open();
    expect(screen.queryByLabelText(/name/i)).toBeNull();
    expect(screen.queryByLabelText("Email")).toBeNull();
    expect(screen.queryByRole("checkbox", { name: /stay in touch/ })).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: FEEDBACK.reply }));
    expect(screen.getByLabelText("Email")).toBeRequired();
    expect(screen.getByRole("checkbox", { name: /stay in touch/ })).not.toBeChecked();
  });

  it("keeps the hidden field out of the accessibility tree and out of the tab order", () => {
    open();
    const trap = document.querySelector<HTMLInputElement>('input[name="_human_check"]')!;
    expect(trap.tabIndex).toBe(-1);
    expect(trap.closest("[inert]")).not.toBeNull();
    expect(trap.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.queryByText(/Leave this field empty/)).toBeNull();
  });

  it("sends the reply email and the keep-in-touch consent", async () => {
    open();
    fireEvent.click(screen.getByRole("checkbox", { name: FEEDBACK.reply }));
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ada@example.org" } });
    fireEvent.click(screen.getByRole("checkbox", { name: /stay in touch/ }));
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Hello" } });
    now += 5000;
    await send();
    expect(lastPayload()).toMatchObject({ email: "ada@example.org", keep_in_touch: true });
  });

  it("refuses a send under 2 s, then simulates it off production and logs the payload", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    open();
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Clear case studies" } });
    now += 1500;
    await send();
    expect(screen.getByRole("alert")).toHaveTextContent("Take a moment");
    now += 3000;
    await send();
    expect(screen.getByRole("status")).toHaveTextContent("Thank you, your feedback was sent.");
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(lastPayload()).toMatchObject({ message: "Clear case studies", env: "local", time_to_submit_ms: 4500 });
    expect(lastPayload()).not.toHaveProperty("email");
    expect(sessionStorage.getItem(SESSION_COUNT_KEY)).toBe("1");
  });

  it("asks for the email when a reply was asked for, flags a malformed one, and stops after three sends", async () => {
    open();
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Hello" } });
    fireEvent.click(screen.getByRole("checkbox", { name: FEEDBACK.reply }));
    now += 5000;
    await send();
    expect(screen.getByRole("alert")).toHaveTextContent("Add your email");
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ada@" } });
    await send();
    expect(screen.getByRole("alert")).toHaveTextContent("looks incomplete");
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    sessionStorage.setItem(SESSION_COUNT_KEY, String(MAX_SENDS_PER_SESSION));
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ada@example.org" } });
    await send();
    expect(screen.getByRole("alert")).toHaveTextContent("already sent three messages");
  });
});

describe("feedback: the privacy page says what the form sends", () => {
  it("names Formspree and the masking", () => {
    const privacy = readFileSync("src/pages/Privacy.tsx", "utf8");
    expect(privacy).toContain('id="feedback"');
    expect(privacy).toMatch(/Formspree keeps submissions under its own rules/);
    expect(privacy).toMatch(/masked/);
  });
});
