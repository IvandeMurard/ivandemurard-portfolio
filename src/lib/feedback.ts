// The footer's feedback form: where a message goes, what travels with it, and the client-side guards.
// Real sends happen on the production hosts only. Everywhere else (localhost, the Lovable preview, the journey
// tests) the send is simulated: same success message, payload written to the console, no request to Formspree.
// The message is masked by pattern before it leaves the browser (the same masking as Rose's stored questions).
// Settings Ivan makes in the Formspree dashboard: docs/feedback-form.md.

import { maskPii } from "../../supabase/functions/_shared/mask-pii";

export const FORMSPREE_ENDPOINT = "https://formspree.io/f/mqaywvpg";
export const PRODUCTION_HOSTS = ["ivandemurard.com", "www.ivandemurard.com"] as const;

/** A submit sooner than this after the form appeared is refused. */
export const MIN_SUBMIT_MS = 2000;
/** Sends allowed per browser session (sessionStorage: one tab, cleared when it closes). */
export const MAX_SENDS_PER_SESSION = 3;
export const SESSION_COUNT_KEY = "feedback_sends";

export type FeedbackEnv = "production" | "preview" | "local";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1", "[::1]"]);

export const feedbackEnv = (hostname: string): FeedbackEnv => {
  const host = hostname.toLowerCase();
  if ((PRODUCTION_HOSTS as readonly string[]).includes(host)) return "production";
  if (LOCAL_HOSTS.has(host) || host.endsWith(".localhost") || host.endsWith(".local")) return "local";
  return "preview";
};

/** The referrer's host only, never its path or query. Empty when there is none or it cannot be read. */
export const referrerHost = (referrer: string): string => {
  if (!referrer) return "";
  try {
    return new URL(referrer).host;
  } catch {
    return "";
  }
};

// Deliberately simple: one @, a dot in the domain, no spaces. Formspree validates again on its side.
export const isValidEmail = (email: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export type FeedbackInput = {
  message: string;
  /** The visitor ticked "I'd like a reply": the email is then required, and sent. */
  wantsReply: boolean;
  email: string;
  /** "Keep my email to stay in touch": consent, sent only with a reply email. */
  keepInTouch: boolean;
  /** The hidden field: a person leaves it empty. */
  humanCheck: string;
};

/** Context and anti-spam signals only: no browser, theme, language or typing signals. */
export type FeedbackContext = {
  hostname: string;
  page: string;
  referrer: string;
  webdriver: boolean;
  siteVersion: string;
  timeToSubmitMs: number;
};

export type FeedbackPayload = {
  message: string;
  email?: string;
  keep_in_touch?: boolean;
  page: string;
  referrer_host: string;
  site_version: string;
  env: FeedbackEnv;
  _human_check: string;
  webdriver: boolean;
  time_to_submit_ms: number;
};

export const buildPayload = (input: FeedbackInput, ctx: FeedbackContext): FeedbackPayload => {
  const email = input.wantsReply ? input.email.trim() : "";
  return {
    message: maskPii(input.message.trim()),
    ...(email ? { email, keep_in_touch: input.keepInTouch } : {}),
    page: ctx.page,
    referrer_host: referrerHost(ctx.referrer),
    site_version: ctx.siteVersion,
    env: feedbackEnv(ctx.hostname),
    _human_check: input.humanCheck,
    webdriver: ctx.webdriver,
    time_to_submit_ms: Math.max(0, Math.round(ctx.timeToSubmitMs)),
  };
};

export type GuardReason = "empty-message" | "missing-email" | "invalid-email" | "too-fast" | "session-limit";
export type GuardResult = { ok: true } | { ok: false; reason: GuardReason };

/** Client-side checks, in the order a visitor would want to hear about them. */
export const checkSubmit = (
  input: FeedbackInput,
  s: { timeToSubmitMs: number; sentThisSession: number },
): GuardResult => {
  if (s.sentThisSession >= MAX_SENDS_PER_SESSION) return { ok: false, reason: "session-limit" };
  if (!input.message.trim()) return { ok: false, reason: "empty-message" };
  if (input.wantsReply) {
    const email = input.email.trim();
    if (!email) return { ok: false, reason: "missing-email" };
    if (!isValidEmail(email)) return { ok: false, reason: "invalid-email" };
  }
  if (s.timeToSubmitMs < MIN_SUBMIT_MS) return { ok: false, reason: "too-fast" };
  return { ok: true };
};

export const readSessionCount = (storage: Pick<Storage, "getItem"> | undefined): number => {
  try {
    const n = Number(storage?.getItem(SESSION_COUNT_KEY) ?? 0);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
};

export const bumpSessionCount = (storage: Pick<Storage, "getItem" | "setItem"> | undefined): number => {
  const next = readSessionCount(storage) + 1;
  try {
    storage?.setItem(SESSION_COUNT_KEY, String(next));
  } catch {
    // Storage blocked: the limit cannot be kept, the send still goes through.
  }
  return next;
};

export type SendResult = { ok: true; simulated: boolean } | { ok: false };

/**
 * Sends the payload to Formspree on the production hosts; anywhere else, logs it and reports success without any
 * request. A filled hidden field is answered with success and nothing is sent or logged as a real message.
 */
export const sendFeedback = async (
  payload: FeedbackPayload,
  deps: { hostname: string; fetchImpl?: typeof fetch; log?: (...args: unknown[]) => void },
): Promise<SendResult> => {
  const log = deps.log ?? ((...args: unknown[]) => console.info(...args));
  if (payload._human_check) return { ok: true, simulated: true };
  if (feedbackEnv(deps.hostname) !== "production") {
    log(`[feedback] simulated send (${payload.env}): nothing was sent to Formspree.`, payload);
    return { ok: true, simulated: true };
  }
  const doFetch = deps.fetchImpl ?? fetch;
  try {
    const res = await doFetch(FORMSPREE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    return res.ok ? { ok: true, simulated: false } : { ok: false };
  } catch {
    return { ok: false };
  }
};
