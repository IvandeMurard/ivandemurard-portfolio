import { useEffect, useRef, useState, type FormEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { TransitionLink as Link } from "@/hooks/useViewTransition";
import { FEEDBACK, type FeedbackPrompt } from "@/content/feedback";
import {
  buildPayload,
  bumpSessionCount,
  checkSubmit,
  readSessionCount,
  sendFeedback,
  type GuardReason,
} from "@/lib/feedback";

declare const __SITE_VERSION__: string | undefined;
const SITE_VERSION = typeof __SITE_VERSION__ === "string" && __SITE_VERSION__ ? __SITE_VERSION__ : "unknown";

const sessionStore = (): Storage | undefined => {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
};

const GUARD_MESSAGES: Record<GuardReason, string> = {
  "empty-message": "Write a message before sending.",
  "missing-email": "Add your email so Ivan can reply, or untick the reply box.",
  "invalid-email": "This email address looks incomplete.",
  "too-fast": "Take a moment to write your message, then send it again.",
  "session-limit": "This browser session has already sent three messages. Thank you for them.",
};
const SEND_FAILED = "The message could not be sent. Try again in a moment, or write to Ivan by email.";

const fieldClass =
  "mt-2 block w-full rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-base text-on-surface focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-secondary";
const labelClass = "block font-body text-meta text-on-surface";
const checkClass = "mt-0.5 h-4 w-4 shrink-0 accent-primary";

// React 18 does not know the inert attribute: an empty string sets it.
const INERT = { inert: "" } as Record<string, string>;

type Status = "idle" | "sending" | "sent";

const FeedbackForm = ({ onDone }: { onDone: () => void }) => {
  const shownAt = useRef(Date.now());
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [wantsReply, setWantsReply] = useState(false);

  useEffect(() => {
    shownAt.current = Date.now();
  }, []);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    const fd = new FormData(e.currentTarget);
    const input = {
      message: String(fd.get("message") ?? ""),
      wantsReply: fd.get("reply") === "yes",
      email: String(fd.get("email") ?? ""),
      keepInTouch: fd.get("keep_in_touch") === "yes",
      humanCheck: String(fd.get("_human_check") ?? ""),
    };
    const timeToSubmitMs = Date.now() - shownAt.current;
    const storage = sessionStore();
    const guard = checkSubmit(input, { timeToSubmitMs, sentThisSession: readSessionCount(storage) });
    const refused = "reason" in guard ? guard.reason : null;
    setEmailInvalid(refused === "invalid-email" || refused === "missing-email");
    if (refused) {
      setError(GUARD_MESSAGES[refused]);
      return;
    }
    setError(null);
    setStatus("sending");
    const payload = buildPayload(input, {
      hostname: window.location.hostname,
      page: window.location.pathname,
      referrer: document.referrer,
      webdriver: navigator.webdriver === true,
      siteVersion: SITE_VERSION,
      timeToSubmitMs,
    });
    const result = await sendFeedback(payload, { hostname: window.location.hostname });
    if (!result.ok) {
      setStatus("idle");
      setError(SEND_FAILED);
      return;
    }
    bumpSessionCount(storage);
    setStatus("sent");
  };

  if (status === "sent") {
    return (
      <div className="space-y-6">
        <p role="status" className="font-body text-base text-on-surface">
          Thank you, your feedback was sent.
        </p>
        <button
          type="button"
          onClick={onDone}
          className="rounded-sm bg-primary px-4 py-2 font-body text-meta text-on-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-secondary"
        >
          Close
        </button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-5">
      <div>
        <label htmlFor="feedback-message" className={labelClass}>
          Message
        </label>
        <textarea id="feedback-message" name="message" required rows={5} className={fieldClass} />
      </div>
      <div className="space-y-3">
        <label className="flex items-start gap-3 font-body text-meta text-on-surface">
          <input
            type="checkbox"
            name="reply"
            value="yes"
            checked={wantsReply}
            onChange={(e) => setWantsReply(e.currentTarget.checked)}
            aria-controls="feedback-reply"
            aria-expanded={wantsReply}
            className={checkClass}
          />
          <span>{FEEDBACK.reply}</span>
        </label>
        {wantsReply && (
          <div id="feedback-reply" className="space-y-3">
            <div>
              <label htmlFor="feedback-email" className={labelClass}>
                Email
              </label>
              <input
                id="feedback-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                aria-invalid={emailInvalid || undefined}
                className={fieldClass}
              />
            </div>
            <label className="flex items-start gap-3 font-body text-meta text-on-surface">
              <input type="checkbox" name="keep_in_touch" value="yes" className={checkClass} />
              <span>{FEEDBACK.keepInTouch}</span>
            </label>
          </div>
        )}
      </div>
      {/* Out of reach for people, keyboards and assistive tech (inert); a bot that fills every field fills this one. */}
      <div {...INERT} aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }}>
        <input name="_human_check" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <p role="alert" className="min-h-[1.25rem] font-body text-meta text-error">
        {error}
      </p>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-body text-meta text-on-surface-variant">
          The{" "}
          <Link to="/privacy#feedback" className="underline decoration-outline-variant underline-offset-4 hover:text-primary">
            Privacy
          </Link>{" "}
          page lists what is sent with your message.
        </p>
        <button
          type="submit"
          disabled={status === "sending"}
          className="shrink-0 rounded-sm bg-primary px-4 py-2 font-body text-meta text-on-primary disabled:opacity-60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-secondary"
        >
          {status === "sending" ? "Sending" : "Send"}
        </button>
      </div>
    </form>
  );
};

/**
 * A "Send feedback" link and the dialog it opens, with the question for where it sits. The link is the dialog's
 * trigger, so closing (Escape, the close button, Close) returns focus to it. The form remounts on every opening, so
 * its timer restarts.
 */
export const FeedbackLink = ({ prompt = "general", className }: { prompt?: FeedbackPrompt; className?: string }) => {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={className}>
          {FEEDBACK.link}
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-outline-variant bg-surface text-on-surface">
        <DialogTitle className="pr-6 font-headline text-2xl text-heading">{FEEDBACK.prompts[prompt]}</DialogTitle>
        <DialogDescription className="sr-only">Send Ivan a message about this portfolio.</DialogDescription>
        {open && <FeedbackForm onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
};

export default FeedbackLink;
