import { useEffect, useRef, useState, type FormEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { TransitionLink as Link } from "@/hooks/useViewTransition";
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
  "invalid-email": "This email address looks incomplete.",
  "too-fast": "Take a moment to write your message, then send it again.",
  "session-limit": "This browser session has already sent three messages. Thank you for them.",
};
const SEND_FAILED = "The message could not be sent. Try again in a moment, or write to Ivan by email.";

const fieldClass =
  "mt-2 block w-full rounded-sm border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body text-base text-on-surface focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-secondary";
const labelClass = "block font-body text-meta text-on-surface";

type Status = "idle" | "sending" | "sent";

const FeedbackForm = ({ onDone }: { onDone: () => void }) => {
  const shownAt = useRef(Date.now());
  const interacted = useRef(false);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [hasEmail, setHasEmail] = useState(false);

  useEffect(() => {
    shownAt.current = Date.now();
  }, []);

  const markInteraction = () => {
    interacted.current = true;
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    const fd = new FormData(e.currentTarget);
    const input = {
      message: String(fd.get("message") ?? ""),
      name: String(fd.get("name") ?? ""),
      email: String(fd.get("email") ?? ""),
      keepInTouch: fd.get("keep_in_touch") === "yes",
      humanCheck: String(fd.get("_human_check") ?? ""),
    };
    const timeToSubmitMs = Date.now() - shownAt.current;
    const storage = sessionStore();
    const guard = checkSubmit(input, { timeToSubmitMs, sentThisSession: readSessionCount(storage) });
    const refused = "reason" in guard ? guard.reason : null;
    setEmailInvalid(refused === "invalid-email");
    if (refused) {
      setError(GUARD_MESSAGES[refused]);
      return;
    }
    setError(null);
    setStatus("sending");
    const payload = buildPayload(input, {
      hostname: window.location.hostname,
      page: window.location.pathname,
      lang: document.documentElement.lang || navigator.language || "",
      theme: document.documentElement.dataset.mood ?? "",
      ua: navigator.userAgent,
      referrer: document.referrer,
      webdriver: navigator.webdriver === true,
      siteVersion: SITE_VERSION,
      timeToSubmitMs,
      interacted: interacted.current,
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
    <form noValidate onSubmit={onSubmit} onKeyDown={markInteraction} onPointerMove={markInteraction} className="space-y-5">
      <div>
        <label htmlFor="feedback-message" className={labelClass}>
          Message
        </label>
        <textarea id="feedback-message" name="message" required rows={5} className={fieldClass} />
      </div>
      <div>
        <label htmlFor="feedback-name" className={labelClass}>
          Name (optional)
        </label>
        <input id="feedback-name" name="name" type="text" autoComplete="name" className={fieldClass} />
      </div>
      <div>
        <label htmlFor="feedback-email" className={labelClass}>
          Email (optional)
        </label>
        <p id="feedback-email-hint" className="mt-1 font-body text-meta text-on-surface-variant">
          Leave your email if you'd like a reply
        </p>
        <input
          id="feedback-email"
          name="email"
          type="email"
          autoComplete="email"
          aria-describedby="feedback-email-hint"
          aria-invalid={emailInvalid || undefined}
          onChange={(e) => setHasEmail(e.currentTarget.value.trim() !== "")}
          className={fieldClass}
        />
        <label className={`mt-3 flex items-start gap-3 font-body text-meta text-on-surface ${hasEmail ? "" : "opacity-60"}`}>
          <input
            type="checkbox"
            name="keep_in_touch"
            value="yes"
            disabled={!hasEmail}
            className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
          />
          <span>Ivan may keep my email in his contacts to stay in touch (optional)</span>
        </label>
      </div>
      {/* Hidden from people and assistive tech; a bot that fills every field fills this one too. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }}>
        <label htmlFor="feedback-human-check">Leave this field empty</label>
        <input id="feedback-human-check" name="_human_check" type="text" tabIndex={-1} autoComplete="off" />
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

/** The footer's discreet link and the dialog it opens. The form remounts on every opening, so its timer restarts. */
export const FeedbackLink = ({ className }: { className?: string }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        Help improve the portfolio, leave a feedback
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-outline-variant bg-surface text-on-surface">
          <DialogTitle className="font-headline text-2xl text-heading">Help improve the portfolio</DialogTitle>
          <DialogDescription className="sr-only">Send Ivan a message about this portfolio.</DialogDescription>
          {open && <FeedbackForm onDone={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default FeedbackLink;
