import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { setRoseNotes, useRoseNotes } from "@/lib/roseNotes";
import { useChat } from "@ai-sdk/react";
import type { UIMessage } from "ai";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/button";
import { useMoodOptional } from "@/components/MoodProvider";
import { moodAnswer, roseSiteCommand, runMusicCommand } from "./roseLightCommand";
import { useAmbienceOptional } from "@/components/AmbienceProvider";
import { TRACKS, nextTrackIndex } from "@/content/tracks";
import { cn } from "@/lib/utils";
import { getRosePrompts, type RosePrompt, SECTION_PROMPTS } from "@/content/rosePrompts";
import { Link, useLocation } from "react-router-dom";
import { RoseBookingCard } from "./RoseBookingCard";
import { RoseBookingLine } from "./RoseBookingLine";
import { RoseMarkdown } from "./roseMarkdown";
import { loadSourceLabels } from "@/lib/sourceLinks";
import { CAL_URL } from "./roseConfig";
import { bookingSafeAnswer, normalizeRoseText, stripLeakedRoseToolCalls } from "./roseAnswer";
import { isRoseFollowupAllowed, shouldSuppressRoseFollowups } from "../../../supabase/functions/_shared/rose-tool-contract";
import { logRoseEvent } from "./roseEvents";
import { finishRoseRequest, startRoseRequest } from "./roseMeasurement";
import { CompassMark } from "./CompassMark";
import { RoseSelectionAsk, passageQuestion } from "./RoseSelectionAsk";
import { expireIfIdle, getRoseChat, getRoseMinimised, getRoseOpen, getSessionId, resetRoseChat, saveMessages, setRoseMinimised, setRoseOpen } from "./roseSession";
import { ROSE_DATA_SHORT } from "@/content/roseDataContract";
import { useIsTouch } from "@/hooks/useIsTouch";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useDictation } from "@/components/rose/useDictation";
import { ROSE_EMPTY_ANSWER, ROSE_PAUSED, ROSE_STATUS, type RoseStatus } from "@/content/roseStatus";
import { isRoseUnavailableError } from "../../../supabase/functions/_shared/rose-provider";
import { ROSE_BOOKING_LINE_PART } from "../../../supabase/functions/_shared/rose-booking-line";
import { ExternalMark } from "@/components/ui/ExternalMark";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { roseTranscript, transcriptFileName, type TranscriptTurn } from "./roseTranscript";
import { RoseWelcome, useRoseWelcome } from "./RoseWelcome";
import { ListenPlayer } from "./listen/ListenPlayer";
import { ListenMini } from "./listen/ListenMini";
import { useListenOptional } from "@/components/listen/ListenProvider";
import { summaryRequest } from "@/components/listen/summaryRequest";
import { canListen, LISTEN_ANSWERS_ENABLED, requestAnswerAudio } from "./listen/listenClient";
import { formatListenDuration, listenSummaryFor } from "@/content/listenSummaries";
import { textToSend } from "../../../supabase/functions/_shared/listen-core";


const renderText = (m: UIMessage): string =>
  Array.isArray(m.parts)
    ? m.parts
        .map((p) => (p.type === "text" ? p.text : ""))
        .map((t) => t.trim())
        .filter(Boolean)
        // One answer per message: drop paragraphs a later step repeated verbatim.
        .join("\n\n")
        .split(/\n{2,}/)
        .filter((para, i, all) => all.indexOf(para) === i)
        .join("\n\n")
    : "";

type ToolPart = { type: string; input?: Record<string, unknown> };
const findTool = (m: UIMessage, name: string): ToolPart | undefined =>
  Array.isArray(m.parts)
    ? (m.parts as ToolPart[]).find((p) => typeof p.type === "string" && p.type === `tool-${name}`)
    : undefined;

type Section = { id: string; heading: string } | null;

/** Heading text without its anchor link. */
const headingText = (h: HTMLElement): string => {
  const c = h.cloneNode(true) as HTMLElement;
  c.querySelectorAll("a, button").forEach((n) => n.remove());
  return (c.textContent ?? "").replace(/\s+/g, " ").trim();
};

/**
 * The section closest above the upper third of the viewport: an h2[id], or a step inside one that a figure marks
 * with data-rose-section (its id) and data-rose-heading (its name). A data-rose-section-end marker, after the
 * figure, hands the section back to the h2 it sits in. Read on every pick: a figure may swap its markup after load.
 */
const SECTION_SELECTOR = "main h2[id], main [data-rose-section], main [data-rose-section-end]";

const useSectionInView = (pathname: string, onChange?: (id: string | null) => void): React.MutableRefObject<Section> => {
  const ref = useRef<Section>(null);
  const cb = useRef(onChange);
  cb.current = onChange;
  useEffect(() => {
    ref.current = null;
    cb.current?.(null);
    const headings = Array.from(document.querySelectorAll<HTMLHeadingElement>("main h2[id]"));
    if (!headings.length) return;
    const pick = () => {
      const line = window.innerHeight / 3;
      let current: Section = null;
      let h2: Section = null;
      for (const el of Array.from(document.querySelectorAll<HTMLElement>(SECTION_SELECTOR))) {
        const isH2 = el.tagName === "H2";
        const step = !isH2 && el.dataset.roseSection ? el : null;
        if (isH2) h2 = { id: el.id, heading: headingText(el).slice(0, 120) };
        if (el.getBoundingClientRect().top > line) continue;
        if (isH2) current = h2;
        else if (step) current = { id: step.dataset.roseSection!, heading: (step.dataset.roseHeading ?? "").slice(0, 120) };
        else current = h2;
      }
      ref.current = current;
      cb.current?.(ref.current?.id ?? null);
    };
    const io = new IntersectionObserver(() => pick(), { rootMargin: "0px 0px -66% 0px" });
    headings.forEach((h) => io.observe(h));
    window.addEventListener("scroll", pick, { passive: true });
    pick();
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", pick);
    };
  }, [pathname]);
  return ref;
};

/** The paused notice: shown when Rose is paused, and when the provider refuses for quota or credits. */
// On a phone the dock offers the chapter's starters once the reader stops scrolling (READER_STILL_MS), and folds them
// away as soon as the page moves again (docs/rose-composer-ux.md, section 14).
const READER_STILL_MS = 1200;
const useReaderStill = (enabled: boolean): boolean => {
  const [still, setStill] = useState(false);
  useEffect(() => {
    if (!enabled) { setStill(false); return; }
    let timer = window.setTimeout(() => setStill(true), READER_STILL_MS);
    const onScroll = () => {
      setStill(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setStill(true), READER_STILL_MS);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.clearTimeout(timer); window.removeEventListener("scroll", onScroll); };
  }, [enabled]);
  return still;
};

const RosePausedNotice = () => (
  <>
    <p>{ROSE_PAUSED.text}</p>
    <p className="mt-4 flex flex-wrap gap-2">
      {ROSE_PAUSED.links.map((l) => (
        <Link
          key={l.href}
          to={l.href}
          className="rounded-full border border-secondary px-4 py-1.5 text-xs text-secondary transition-colors hover:bg-secondary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
        >
          {l.label}
        </Link>
      ))}
    </p>
  </>
);

/** Tallest the open dock's field grows before it scrolls: about six lines. */
export const ROSE_FIELD_MAX_PX = 144;

export const RoseDock = ({ roseStatus = ROSE_STATUS }: { roseStatus?: RoseStatus }) => {
  // Paused: no request to rose-chat or rose-event, no input, no starters.
  const paused = roseStatus === "paused";
  const moodControl = useMoodOptional();
  const ambience = useAmbienceOptional();
  const isTouch = useIsTouch();
  const foldGesture = useRef<{ x: number; y: number; id: number } | null>(null);
  const notesOn = useRoseNotes();
  const notesHintId = useId();
  const [open, setOpenState] = useState(getRoseOpen);
  const [promptOverride, setPromptOverride] = useState<RosePrompt[] | null>(null);
  const setOpen = (v: boolean) => {
    if (!v) setPromptOverride(null);
    setRoseOpen(v);
    setOpenState(v);
  };
  // The "⌄" button folds the open panel back to the bar at the bottom of the page. The conversation is kept and
  // focus moves to the bar.
  const fold = () => {
    setOpen(false);
    requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-rose-bar]")?.focus());
  };
  const [confirmClear, setConfirmClear] = useState(false);
  // A short confirmation under the field after a copy (2.5 s), read by screen readers.
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<number | undefined>(undefined);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const showNotice = (text: string) => {
    setNotice(text);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 2500);
  };
  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);
  const [detectedIntent, setDetectedIntent] = useState<
    "product" | "technical" | "culture" | "exploring" | null
  >(null);
  const [inputValue, setInputValue] = useState("");
  // A passage the visitor selected and attached with "Ask Rose": it goes with the next typed question, then clears.
  const [quote, setQuote] = useState<string | null>(null);
  const [focusWithin, setFocusWithin] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);
  // Rose's welcome replaces the resting homepage bar once per session, outside the conversation.
  const welcome = useRoseWelcome({ dockOpen: open, dockRef });
  // Echo from the homepage Rose card: the same compass, answering from the dock.
  const [echo, setEcho] = useState(false);
  const expandedInputRef = useRef<HTMLTextAreaElement>(null);
  // A visible acknowledgement when Rose is asked to open while the dock is already open: a short pulse (400 ms).
  const [pulse, setPulse] = useState(false);
  const pulseTimer = useRef<number | undefined>(undefined);
  const acknowledge = () => {
    setPulse(true);
    window.clearTimeout(pulseTimer.current);
    pulseTimer.current = window.setTimeout(() => setPulse(false), 400);
    const el = dockRef.current;
    if (el && window.matchMedia?.("(max-width: 767px)").matches) {
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) el.scrollIntoView({ block: "nearest" });
    }
    requestAnimationFrame(() => expandedInputRef.current?.focus());
  };
  useEffect(() => () => window.clearTimeout(pulseTimer.current), []);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const sessionId = useMemo(() => getSessionId(), []);
  const { pathname, search } = useLocation();
  // A passage belongs to its page: leaving the page drops it.
  useEffect(() => { setQuote(null); }, [pathname]);
  // Only a chapter change re-renders: setState with the same id is a no-op.
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const prompts = useMemo(
    () => promptOverride ?? getRosePrompts(pathname, activeSectionId),
    [pathname, activeSectionId, promptOverride],
  );
  const sectionRef = useSectionInView(pathname, setActiveSectionId);
  const isHome = pathname === "/";
  const restingHeading = activeSectionId && SECTION_PROMPTS[pathname]?.[activeSectionId] ? sectionRef.current?.heading : null;
  // A phone's field is narrow: "Ask about …" leaves room for the chapter's name before the ellipsis.
  const restingPlaceholder = restingHeading ? `${isTouch ? "Ask about" : "Ask Rose about"} ${restingHeading.replace(/[.\s]+$/, "")}` : "Ask Rose anything";

  // Listen: the page summary (pilot: the Harness note) and Rose's factual answers. The written answer stays shown.
  const summary = useMemo(() => listenSummaryFor(pathname), [pathname]);
  // The reader is one for the whole site (ListenProvider): the dock shows it and drives it. Without a provider, no Listen.
  const L = useListenOptional();
  const listenRef = useRef(L);
  listenRef.current = L;
  const listenActive = !!L && L.current !== null && !paused;
  const playerView = listenActive && !!L?.playerOpen;
  const miniView = listenActive && !playerView && !open;

  // On a computer, at rest, the dock is the composer itself (docs/rose-composer-ux.md, section 8): the starters of the
  // chapter being read, the field in its well, the microphone. "–" minimises it to the bar for this tab; phones keep the bar.
  const isDesktop = useMediaQuery("(min-width: 768px) and (hover: hover) and (pointer: fine)");
  const isPhone = useMediaQuery("(max-width: 767px)");
  const [minimised, setMinimisedState] = useState(getRoseMinimised);
  const setMinimised = (v: boolean) => { setRoseMinimised(v); setMinimisedState(v); };
  const composer = !open && isDesktop && !minimised && !paused && !welcome.candidate;
  // A case study's opening (data-case-opening) is composed above the dock. On a laptop screen, under 860 px tall, there
  // is room for the field only: while the opening fills the upper half of the window, the composer at rest leaves out
  // its starters (docs/rose-composer-ux.md, section 13). They come back once the opening has scrolled up.
  const shortScreen = useMediaQuery("(max-height: 859px)");
  const [openingInView, setOpeningInView] = useState(false);
  useEffect(() => {
    const el = document.querySelector("[data-case-opening]");
    if (!el || typeof IntersectionObserver === "undefined") { setOpeningInView(false); return; }
    // A computer: while the opening reaches into the upper half of the window. A phone: while it still reaches below the
    // middle of the screen (a band at 45 to 50 %), so the well comes back once only a strip of it is left under the header.
    const io = new IntersectionObserver(([e]) => setOpeningInView(e.isIntersecting), { rootMargin: isPhone ? "-45% 0px -50% 0px" : "0px 0px -50% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [pathname, isPhone]);
  const quietOpening = composer && openingInView && shortScreen;
  const openingInViewRef = useRef(openingInView);
  openingInViewRef.current = openingInView;
  // The field in its well: the open dock, and the composer at rest.
  const fieldOpen = open || composer;
  // The field in its well grows with what is typed or dictated (a long dictated sentence), up to ROSE_FIELD_MAX_PX, then scrolls.
  useLayoutEffect(() => {
    const el = expandedInputRef.current;
    if (!el) return;
    el.style.height = "auto";
    const full = el.scrollHeight;
    el.style.height = `${Math.min(full, ROSE_FIELD_MAX_PX)}px`;
    el.style.overflowY = full > ROSE_FIELD_MAX_PX ? "auto" : "hidden";
  }, [inputValue, fieldOpen]);

  // Dictation on a computer, on-device only (useDictation). Phones keep their keyboard's microphone. The recognised text
  // joins what is already in the field; nothing is sent until the visitor sends it.
  const dictation = useDictation({
    enabled: fieldOpen && !isTouch,
    onDone: (text) => {
      setInputValue((v) => (v.trim() ? `${v.trimEnd()} ${text}` : text));
      requestAnimationFrame(() => expandedInputRef.current?.focus());
    },
  });
  const listening = dictation.status === "listening";
  const { stop: stopDictation } = dictation;
  useEffect(() => { if (!fieldOpen) stopDictation(); }, [fieldOpen, stopDictation]);
  useEffect(() => {
    if (!listening) return;
    // Escape stops dictation only: it must not also fold or close the dock.
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); stopDictation(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [listening, stopDictation]);
  // The microphone hears the header record: lower it while dictating, then put it back.
  const ambienceRef = useRef(ambience);
  ambienceRef.current = ambience;
  useEffect(() => {
    const a = ambienceRef.current;
    if (!listening || !a || a.muted) return;
    const before = a.volume;
    a.setVolume(Math.min(before, 0.15));
    return () => { ambienceRef.current?.setVolume(before); };
  }, [listening]);

  const [chat, setChat] = useState(() => getRoseChat(sessionId));
  const { messages, status, error } = useChat({ chat });
  const isLoading = status === "submitted" || status === "streaming";

  // Persist settled turns to this tab's sessionStorage.
  useEffect(() => {
    if (status === "ready" || status === "error") saveMessages(messages);
  }, [messages, status]);

  // Page context refreshes per request; an idle hour expires the conversation.
  useEffect(() => {
    const fresh = expireIfIdle(sessionId);
    if (fresh) setChat(fresh);
    setConfirmClear(false);
    setPromptOverride(null);
  }, [pathname, sessionId]);

  const clearConversation = () => {
    log("rose_conversation_cleared");
    setChat(resetRoseChat(sessionId));
    setDetectedIntent(null);
    setInputValue("");
    setConfirmClear(false);
    requestAnimationFrame(() => expandedInputRef.current?.focus());
  };

  const log = (kind: Parameters<typeof logRoseEvent>[0]["kind"], label?: string, usedChip = false) =>
    !paused && logRoseEvent({
      session_id: sessionId,
      path: pathname,
      section_id: sectionRef.current?.id ?? null,
      kind,
      label_or_question: label ?? null,
      used_chip: usedChip,
    });

  // Homepage: the dock waits until the hero call to action has scrolled away.
  // Pages whose hero already shows the dock mark it with data-rose-hero.
  useEffect(() => {
    const hero = document.querySelector("[data-rose-hero]");
    if (!isHome && !hero) { setPastHero(true); return; }
    setPastHero(false);
    const cta = hero ?? document.querySelector('[data-cta="primary"]');
    if (!cta) { setPastHero(true); return; }
    const io = new IntersectionObserver(([e]) => {
      setPastHero(!e.isIntersecting && e.boundingClientRect.top < 0);
    });
    io.observe(cta);
    return () => io.disconnect();
  }, [isHome, pathname, search]);

  // The dock never hides the end of a page. It floats at the bottom of the viewport, so the page reserves, below its
  // last line, the space the COLLAPSED dock takes: its measured height, its distance from the edge (16 px, 24 px from
  // md up) and 16 px of air. The value is published as --rose-dock-reserve and used by SiteLayout (the footer's padding,
  // or a spacer when a page has no footer). It is measured, not guessed: the dock wraps differently at each width.
  // While the dock is open it overlays the page, and the reserve keeps its collapsed value.
  useEffect(() => {
    const el = dockRef.current;
    if (!el) return;
    const root = document.documentElement;
    const measure = () => {
      if (open) return;
      // Hidden on the homepage until the hero is past (the same rule as `hidden` below): nothing to clear then.
      if (!pastHero) { root.style.removeProperty("--rose-dock-reserve"); return; }
      const bottom = parseFloat(getComputedStyle(el).bottom) || 0;
      const reserve = `${Math.ceil(el.offsetHeight + bottom + 16)}px`;
      root.style.setProperty("--rose-dock-reserve", reserve);
      // The opening is sized on the dock as it stands at the opening, and keeps that size: a later chapter's two rows of
      // starters, or their return, never resize the panel above the reader.
      if (openingInViewRef.current) root.style.setProperty("--rose-dock-opening", reserve);
    };
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
      root.style.removeProperty("--rose-dock-reserve");
    };
  }, [open, pastHero, openingInView]);
  useEffect(() => () => { document.documentElement.style.removeProperty("--rose-dock-opening"); }, [pathname]);

  const wasOpen = useRef(open);
  useEffect(() => {
    if (open && wasOpen.current) { wasOpen.current = false; return; }
    wasOpen.current = false;
    if (open) {
      log("opened");
      requestAnimationFrame(() => expandedInputRef.current?.focus());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = (text: string, suggested?: RosePrompt, kind: "question" | "chip" | "followup" = "question") => {
    const trimmed = text.trim();
    if (paused || !trimmed || isLoading) return;
    const fresh = expireIfIdle(sessionId);
    if (fresh) setChat(fresh);
    if (!open) setOpen(true);
    setInputValue("");
    const section = sectionRef.current;
    const activeChat = fresh ?? chat;
    // Lights and the record: handled here, in the visitor's gesture, with no model call and out of model history.
    const command = roseSiteCommand(trimmed);
    let localAnswer: string | null = null;
    if (command?.kind === "mood" && moodControl) {
      moodControl.setPreview(null);
      moodControl.setMood(command.mood);
      localAnswer = moodAnswer(command.mood, command.lang);
    } else if (command?.kind === "music") {
      localAnswer = runMusicCommand(command.action, command.lang, ambience ? {
        available: ambience.available, muted: ambience.muted, volume: ambience.volume,
        toggleMute: ambience.toggleMute, setVolume: ambience.setVolume, nextTrack: ambience.nextTrack,
        nextTitle: TRACKS[nextTrackIndex(ambience.track)]?.title.replace(" · ", ", ") ?? "",
      } : null);
    }
    if (localAnswer !== null) {
      activeChat.messages = [...activeChat.messages,
        { id: crypto.randomUUID(), role: "user", parts: [{ type: "text", text: trimmed }], metadata: { rose_local_control: true } },
        { id: crypto.randomUUID(), role: "assistant", parts: [{ type: "text", text: localAnswer }], metadata: { rose_local_control: true } },
      ];
      saveMessages(activeChat.messages);
      return;
    }
    log(kind, suggested?.label ?? trimmed, !!suggested || kind === "followup");
    startRoseRequest(sessionId, pathname, activeChat.id);
    void activeChat.sendMessage(
      { text: trimmed },
      {
        body: {
          page: {
            path: pathname,
            title: typeof document !== "undefined" ? document.title : "",
            ...(section ? { section_id: section.id, section_heading: section.heading } : {}),
          },
          ...(suggested
            ? { suggested: { label: suggested.label, intent: suggested.intent ?? null } }
            : {}),
        },
      },
    ).catch(() => finishRoseRequest(true, activeChat.id));
  };

  // The "Book a call" chip and the booking line under a profile answer do exactly this: the same event, the same tab.
  const openBooking = () => {
    logRoseEvent({ session_id: sessionId, path: pathname, kind: "booking_clicked", booking_source: "chip" });
    window.open(CAL_URL, "_blank", "noopener,noreferrer");
  };

  // The conversation as shown, for Copy and Download: no site commands (lights, record), no tool calls, no booking link.
  const transcript = () => roseTranscript({
    turns: messages.flatMap((m): TranscriptTurn[] => {
      if ((m.metadata as { rose_local_control?: boolean } | undefined)?.rose_local_control) return [];
      const text = renderText(m);
      if (m.role === "user") return [{ role: "user", text }];
      if (m.role !== "assistant") return [];
      const shown = text ? stripLeakedRoseToolCalls(bookingSafeAnswer(text, !!findTool(m, "propose_booking"))) : "";
      return [{ role: "assistant", text: shown.trim() ? normalizeRoseText(shown) : ROSE_EMPTY_ANSWER }];
    }),
    origin: window.location.origin,
    path: pathname,
    date: new Date(),
  });
  const copyConversation = async () => {
    try {
      await navigator.clipboard.writeText(transcript());
      showNotice("Conversation copied as Markdown.");
    } catch {
      showNotice("Copy failed. Use Download as Markdown.");
    }
  };
  const downloadConversation = () => {
    const url = URL.createObjectURL(new Blob([transcript()], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = transcriptFileName(new Date());
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const onChip = (chip: RosePrompt) => {
    if (chip.booking) {
      openBooking();
      return;
    }
    if (chip.intent) setDetectedIntent(chip.intent);
    submit(chip.message, chip, "chip");
  };

  const onFollowup = (text: string) => {
    submit(text, undefined, "followup");
  };

  const onFree = () => {
    if (!inputValue.trim() || isLoading) return;
    if (quote) {
      submit(passageQuestion(inputValue, quote));
      setQuote(null);
      return;
    }
    submit(inputValue);
  };

  // "Ask Rose" on a selection: the passage is attached above the field, and the caret waits for the question.
  const attachPassage = (passage: string) => {
    setQuote(passage);
    setPromptOverride(null);
    if (!open) returnFocusRef.current = (document.activeElement as HTMLElement | null) ?? null;
    setOpen(true);
    requestAnimationFrame(() => requestAnimationFrame(() => expandedInputRef.current?.focus()));
  };

  useEffect(() => {
    const onAsk = (event: Event) => {
      const detail = (event as CustomEvent<{ text?: string; prompts?: RosePrompt[] }>).detail;
      const text = detail?.text;
      // A caller may offer temporary starters for this opening. A generic ask restores the route's own starters.
      setPromptOverride(detail?.prompts?.length ? detail.prompts : null);
      if (!text) {
        // No text: open the dock and focus its input without sending anything (paused: the notice opens instead).
        if (open) { acknowledge(); return; }
        returnFocusRef.current = (document.activeElement as HTMLElement | null) ?? null;
        setOpen(true);
        requestAnimationFrame(() => expandedInputRef.current?.focus());
        return;
      }
      setOpen(true);
      submit(text);
    };
    // A prefill is not a question: the input receives the text, selected, and nothing is sent or logged.
    const onPrefill = (event: Event) => {
      const text = (event as CustomEvent<{ text?: string }>).detail?.text;
      if (!text) return;
      setPromptOverride(null);
      if (!open) returnFocusRef.current = (document.activeElement as HTMLElement | null) ?? null;
      setOpen(true);
      if (paused) return;
      setInputValue(text);
      setPulse(true);
      window.clearTimeout(pulseTimer.current);
      pulseTimer.current = window.setTimeout(() => setPulse(false), 400);
      const select = () => { const el = expandedInputRef.current; if (el) { el.focus(); el.select(); } };
      requestAnimationFrame(() => requestAnimationFrame(select));
    };
    const onOpen = () => {
      setPromptOverride(null);
      if (open) acknowledge();
      else setOpen(true);
    };
    const onAskLoad = () => { void loadSourceLabels(); };
    // A source link was followed: on a narrow screen the dock folds to its bar so the page it points to is in view.
    const onMinimise = () => { if (window.matchMedia?.("(max-width: 767px)").matches) setOpen(false); };
    const onEcho = (e: Event) => setEcho(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener("rose:ask", onAsk as EventListener);
    window.addEventListener("rose:open", onOpen);
    window.addEventListener("rose:prefill", onPrefill);
    window.addEventListener("rose:ask", onAskLoad);
    window.addEventListener("rose:minimise", onMinimise);
    window.addEventListener("rose:echo", onEcho);
    return () => {
      window.removeEventListener("rose:echo", onEcho);
      window.removeEventListener("rose:ask", onAsk as EventListener);
      window.removeEventListener("rose:open", onOpen);
      window.removeEventListener("rose:prefill", onPrefill);
      window.removeEventListener("rose:ask", onAskLoad);
      window.removeEventListener("rose:minimise", onMinimise);
    };
  });

  // Remember the element the reader was on before the dock opened, so
  // Escape can hand focus back to it.
  const openRef = useRef(open);
  openRef.current = open;
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      if (!openRef.current) returnFocusRef.current = e.target as HTMLElement;
    };
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, []);

  // Cmd+K / Ctrl+K opens the dock from anywhere, except inside other text fields.
  // Escape closes it and returns focus to the element that opened it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        const t = e.target as HTMLElement | null;
        const inField = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
        if (inField && !t.closest("[data-rose-dock]")) return;
        e.preventDefault();
        if (!open) returnFocusRef.current = (document.activeElement as HTMLElement | null) ?? null;
        setOpen(true);
        requestAnimationFrame(() => expandedInputRef.current?.focus());
      } else if (e.key === "Escape" && listenRef.current?.playerOpen) {
        // The player closes first: back to the mini-player, the sound goes on.
        e.preventDefault();
        listenRef.current.setPlayerOpen(false);
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        const back = returnFocusRef.current;
        setOpen(false);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (!back || back === document.body) return;
          // The collapsed dock input is replaced while open: focus its successor.
          if (back.isConnected) back.focus();
          else document.querySelector<HTMLElement>("[data-rose-bar]")?.focus();
        }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // The labels of source links come from a registry kept in its own chunk: it starts loading when the dock opens.
  useEffect(() => { if (open) void loadSourceLabels(); }, [open]);

  // On the homepage the dock waits for the hero to scroll away, except while its welcome bar is shown.
  const hidden = !open && messages.length === 0 && !pastHero && !welcome.visible && !listenActive;
  // Minimised on a computer, the bar stays a bar: no starters on focus.
  // A phone at rest: the field in its well, and the chapter's two starters in one row while the reader is still.
  const phoneRest = !open && !isDesktop && !paused && !welcome.candidate;
  // At a case opening a phone shows the round button below, so no starters there either.
  const readerStill = useReaderStill(phoneRest && !hidden && !openingInView);
  // At a case opening a phone shows Rose as a round button only (docs/rose-composer-ux.md, section 15): the opening's
  // TL;DR fills the first screen, and the field would cover its last card. The well comes back once the opening has
  // scrolled up, or as soon as the reader has typed something or moved focus into the dock.
  // While Rose reads, the dock keeps its player strip and field: no round button then.
  const phoneOrb = phoneRest && isPhone && openingInView && !hidden && !focusWithin && !inputValue && !miniView;
  // A passage attached with "Ask Rose" is the visitor's own starting point: the starters step aside while it is there.
  const showChips = open ? messages.length === 0 && !quote : (composer && !quietOpening) || (phoneRest && readerStill) || (focusWithin && !welcome.candidate && !(isDesktop && minimised));
  const minimise = () => {
    setMinimised(true);
    requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-rose-restore]")?.focus());
  };
  const restore = () => {
    setMinimised(false);
    requestAnimationFrame(() => expandedInputRef.current?.focus());
  };
  const lastAssistantId = [...messages].reverse().find((m) => m.role === "assistant")?.id;
  const askedTexts = new Set(messages.filter((m) => m.role === "user").map((m) => renderText(m)));
  const fallbackFollowups = prompts
    .filter((p) => !p.booking && !askedTexts.has(p.label) && !askedTexts.has(p.message))
    .map((p) => p.label);

  const hasConversation = messages.length > 0;
  const reopenLabel = hasConversation ? "Reopen the conversation with Rose" : "Open Rose";

  return (
    <>
      <RoseSelectionAsk enabled={isDesktop && !paused && !isLoading} onAsk={(question) => submit(question)} onAttach={attachPassage} />
      {open ? (
        <button
          aria-label="Close Rose"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-scrim/30 md:hidden"
        />
      ) : null}

      <div
        ref={dockRef}
        data-rose-dock
        aria-hidden={hidden || undefined}
        style={{ transform: hidden ? "translateY(160%)" : "none" }}
        className={cn(
          "fixed z-50 transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none",
          phoneOrb
            ? "bottom-4 right-4"
            : playerView
            ? "bottom-0 left-0 right-0 md:bottom-6 md:left-1/2 md:right-auto md:-ml-[220px] md:w-[440px]"
            : "bottom-4 left-4 right-4 md:left-1/2 md:right-auto md:-ml-[min(280px,calc(50vw-1.5rem))] md:bottom-6 md:w-[min(560px,calc(100vw-3rem))]",
          hidden ? "pointer-events-none opacity-0" : "opacity-100",
        )}
      >
        {playerView ? <ListenPlayer /> : null}
        {phoneOrb ? (
          <button
            type="button"
            data-rose-orb
            aria-label={reopenLabel}
            onClick={() => {
              // Synchronous, inside the tap, so the keyboard comes up on iOS (the same as a tap on the field).
              flushSync(() => setOpen(true));
              expandedInputRef.current?.focus();
            }}
            className="rose-chips-in relative flex h-14 w-14 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-secondary shadow-md shadow-primary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
          >
            <CompassMark className="h-7 w-7" />
            {hasConversation ? <span aria-hidden="true" className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-secondary" /> : null}
          </button>
        ) : null}
        <div
          data-rose-panel
          data-pulse={pulse ? "true" : "false"}
          onFocusCapture={() => setFocusWithin(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocusWithin(false);
          }}
          className={cn(
            "flex flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest",
            (playerView || phoneOrb) && "hidden",
            open ? "max-h-[65vh] md:max-h-[min(600px,80vh)] shadow-xl shadow-primary/10" : "shadow-md shadow-primary/5",
            "transition-[border-color,box-shadow] duration-500 motion-reduce:transition-none",
            pulse && "duration-[150ms]",
            echo && !open && "border-secondary shadow-lg shadow-secondary/20",
            // The pulse: 400 ms, a stronger border and shadow; none under prefers-reduced-motion.
            pulse && "border-secondary shadow-2xl shadow-secondary/30 motion-reduce:border-outline-variant motion-reduce:shadow-xl motion-reduce:shadow-primary/10",
          )}
        >
          {open ? (
            <div
              data-rose-fold-handle
              onPointerDown={(e) => {
                if (e.pointerType !== "touch" || (e.target as HTMLElement).closest("button")) return;
                foldGesture.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerUp={(e) => {
                const gesture = foldGesture.current;
                foldGesture.current = null;
                if (gesture?.id === e.pointerId && e.clientY - gesture.y > 56 && e.clientY - gesture.y > Math.abs(e.clientX - gesture.x)) fold();
              }}
              onPointerCancel={() => { foldGesture.current = null; }}
              className="relative flex shrink-0 touch-none items-center justify-between border-b border-outline-variant px-3 pb-2 pt-5 md:px-5 md:py-3"
            >
              <span aria-hidden="true" className="absolute left-1/2 top-2 h-1 w-9 -translate-x-1/2 rounded-full bg-outline-variant md:hidden" />
              <div className="flex items-center gap-2.5">
                <CompassMark className="h-7 w-7 text-primary" />
                <div className="flex flex-col">
                  <span className="font-headline italic text-base text-heading leading-none">Rose</span>
                  <span className="text-kicker uppercase tracking-[0.18em] text-on-surface-variant">Ivan's contextual agent</span>
                </div>
              </div>
              <div className="flex items-center gap-1">
              {messages.length > 0 && !paused ? (
                  <>
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <button
                          ref={menuTriggerRef}
                          type="button"
                          aria-label="Conversation options"
                          title="Conversation options"
                          className="flex h-11 w-11 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                        >
                          <Icon name="menu" className="text-lg" />
                        </button>
                      </DropdownMenuTrigger>
                      {/* Escape closes the menu only, not the dock. */}
                      <DropdownMenuContent align="end" className="z-[60] min-w-[13rem] rounded-xl border-outline-variant bg-surface-container-lowest text-on-surface" onEscapeKeyDown={(e) => e.stopPropagation()}>
                        <DropdownMenuItem onSelect={() => { void copyConversation(); }} className="gap-2.5 focus:bg-surface-container focus:text-on-surface">
                          <Icon name="content_copy" className="text-base text-on-surface-variant" />Copy conversation
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={downloadConversation} className="gap-2.5 focus:bg-surface-container focus:text-on-surface">
                          <Icon name="download" className="text-base text-on-surface-variant" />Download as Markdown
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="bg-outline-variant" />
                        <DropdownMenuItem onSelect={() => setConfirmClear(true)} className="gap-2.5 focus:bg-surface-container focus:text-on-surface">
                          <Icon name="add_comment" className="text-base text-on-surface-variant" />New conversation
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </>
              ) : null}
              <Button
                variant="ghost"
                size="icon"
                type="button"
                onClick={fold}
                aria-label="Minimise Rose and keep the conversation"
                title="Minimise Rose and keep the conversation"
                // Phones: hidden. There × does the same (the conversation and the draft stay) and the handle folds on a swipe;
                // its room lets "Ivan's contextual agent" hold on one line from 390 px (docs/rose-composer-ux.md, section 9).
                className="h-11 w-11 rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface max-md:hidden"
              >
                <Icon name="expand_more" className="text-lg" />
              </Button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Rose"
                className="rounded-full p-1.5 text-on-surface-variant hover:bg-surface-container hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
              >
                <Icon name="close" className="text-lg" />
              </button>
              </div>
            </div>
          ) : null}

          {/* Its own row under the header: on a phone the header has no room left for it. */}
          {open && confirmClear && messages.length > 0 && !paused ? (
            <div role="group" aria-label="Confirm starting a new conversation" className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-b border-outline-variant px-4 py-2 text-meta text-on-surface-variant md:px-5">
              <span className="mr-auto">Start a new conversation? This one will be cleared.</span>
              <button type="button" onClick={clearConversation} className="rounded-full border border-secondary px-3 py-1 text-secondary hover:bg-secondary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary">Yes</button>
              <button type="button" autoFocus onClick={() => { setConfirmClear(false); requestAnimationFrame(() => menuTriggerRef.current?.focus()); }} className="rounded-full px-3 py-1 hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary">Cancel</button>
            </div>
          ) : null}

          {/* While Rose reads, open or at rest: the player as a strip at the top of the dock, the field still under it
              (Ivan, 13 Dec 2026: a player that replaced the field left no way to ask Rose anything). */}
          {listenActive && !playerView ? (
            <div className="border-b border-outline-variant">
              <ListenMini tabIndex={hidden ? -1 : undefined} />
            </div>
          ) : null}

          {open && paused ? (
            <div role="status" className="flex-1 overflow-y-auto px-5 py-5 text-sm text-on-surface">
              <RosePausedNotice />
            </div>
          ) : null}

          {open && !paused ? (
            <div className={cn("flex-1 overflow-y-auto", (hasConversation || isLoading || error) && "px-5 py-4")} role="log" aria-live="polite">
              <div className="flex flex-col gap-4">
                {messages.map((m, messageIndex) => {
                  const text = renderText(m);
                  if (m.role === "user") {
                    return (
                      <div key={m.id} className="ml-auto max-w-[85%]">
                        <div className="whitespace-pre-line rounded-2xl bg-secondary/10 px-4 py-2.5 text-sm text-on-surface">{text}</div>
                      </div>
                    );
                  }
                  const booking = findTool(m, "propose_booking")?.input as
                    | { intent?: string; reason?: string }
                    | undefined;
                  const follow = findTool(m, "suggest_followups")?.input as { items?: unknown } | undefined;
                  const modelItems = Array.isArray(follow?.items)
                    ? (follow?.items as unknown[]).filter((x): x is string => typeof x === "string" && x.trim().length > 2)
                    : [];
                  const precedingQuestion = [...messages.slice(0, messageIndex)].reverse().find(message => message.role === "user");
                  const allowedModelItems = modelItems.filter(item => isRoseFollowupAllowed(item, {
                    question: precedingQuestion ? renderText(precedingQuestion) : "",
                    pagePath: pathname,
                  }));
                  const suppressFollowups = shouldSuppressRoseFollowups({
                    question: precedingQuestion ? renderText(precedingQuestion) : "",
                    pagePath: pathname,
                  });
                  // Fallback: page starters the visitor has not asked yet, never booking.
                  const localControl = (m.metadata as { rose_local_control?: boolean } | undefined)?.rose_local_control;
                  const items = (localControl || suppressFollowups || booking ? [] : modelItems.length ? allowedModelItems : fallbackFollowups).slice(0, 2).map(normalizeRoseText);
                  return (
                    <div key={m.id} className="mr-auto max-w-[92%]">
                      {(() => {
                        const shown = text ? stripLeakedRoseToolCalls(bookingSafeAnswer(text, !!booking)) : "";
                        const streaming = isLoading && m.id === lastAssistantId;
                        // A finished turn with no text (only tool calls) gets one fallback line, not an empty bubble.
                        if (!shown.trim() && !streaming) {
                          return <RoseMarkdown text={ROSE_EMPTY_ANSWER} streaming={false}
                            onReferenceClick={(target_path) => logRoseEvent({ session_id: sessionId, path: pathname, kind: "rose_link_clicked", target_path })} />;
                        }
                        return shown ? <RoseMarkdown text={shown} streaming={streaming}
                          onReferenceClick={(target_path) => logRoseEvent({ session_id: sessionId, path: pathname, kind: "rose_link_clicked", target_path })} /> : null;
                      })()}
                      {/* Listen: only on a finished, signed, factual answer. A booking answer is an action, not a text to read.
                          Paused behind LISTEN_ANSWERS_ENABLED (docs/rose-listen.md); the page summaries stay. */}
                      {LISTEN_ANSWERS_ENABLED && !paused && L && !booking && text.trim() && !(isLoading && m.id === lastAssistantId) && canListen(m) ? (() => {
                        const id = `answer:${m.id}`;
                        const mine = L.current?.id === id && L.phase !== "idle";
                        return (
                          <button
                            type="button"
                            onClick={() => (mine ? L.toggle() : L.start({
                              id, kind: "answer", title: "Rose · answer", entry: "answer", openPlayer: true,
                              load: () => requestAnswerAudio(sessionId, m),
                              fallbackText: textToSend(m.parts.flatMap((p) => (p.type === "text" ? [p.text] : []))),
                            }))}
                            className="mt-2 inline-flex min-h-11 items-center gap-1 rounded-full border border-outline-variant px-3.5 text-xs text-on-surface hover:border-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                          >
                            <Icon name={mine && L.playing ? "pause" : mine && L.ended ? "replay" : "play_arrow"} className="text-base" />
                            {mine && L.playing ? "Pause" : mine && L.ended ? "Replay" : "Listen"}
                          </button>
                        );
                      })() : null}
                      {/* Once per answer, on a profile question only, and not while the answer is still streaming. */}
                      {!paused && !booking && !(isLoading && m.id === lastAssistantId) && m.parts.some((p) => p.type === ROSE_BOOKING_LINE_PART)
                        ? <RoseBookingLine onBook={openBooking} /> : null}
                      {booking ? (
                        <RoseBookingCard
                          intent={(booking.intent as "product" | "technical" | "culture" | "exploring" | undefined) ?? detectedIntent}
                          reason={booking.reason ?? ""}
                          sessionId={sessionId}
                        />
                      ) : null}
                      {items.length && m.id === lastAssistantId && !isLoading ? (
                        <div className="mt-3 flex flex-wrap gap-2" aria-label="Suggested follow-ups">
                          {items.map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => onFollowup(q)}
                              className="rounded-full border border-outline-variant bg-surface-container px-3.5 py-1.5 text-xs text-on-surface transition-colors hover:border-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })}

                {isLoading ? (
                  <div className="mr-auto flex items-center gap-1.5 text-sm text-on-surface-variant">
                    <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-secondary" />
                    <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-secondary [animation-delay:0.15s]" />
                    <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-secondary [animation-delay:0.3s]" />
                  </div>
                ) : null}

                {error ? (
                  isRoseUnavailableError(error)
                    ? <div role="status" className="text-sm text-on-surface"><RosePausedNotice /></div>
                    : <p className="text-xs text-destructive">Rose lost the thread for a moment. Please feel free to try again, or reach out to Ivan directly.</p>
                ) : null}
              </div>
            </div>
          ) : null}

          {showChips && !paused ? (
            <div className={cn("flex items-start gap-2 px-4", open ? "py-3" : "pt-3", phoneRest && "rose-chips-in")}>
              <div className={cn("flex min-w-0 flex-1 gap-2", phoneRest ? "rose-chip-row -mx-4 flex-nowrap overflow-x-auto px-4" : "flex-wrap")}>
              {/* The starter question of a page that has a validated summary. It opens the audiogram, it asks Rose nothing. */}
              {/* Not in the composer at rest: it keeps to the chapter's two starters (one row on most pages). */}
              {summary && L && !composer && L.current?.id !== `summary:${summary.slug}` ? (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { L.start(summaryRequest(summary.slug, "dock_starter", { openPlayer: true })); setOpen(false); }}
                  tabIndex={hidden ? -1 : undefined}
                  className="inline-flex items-center gap-1 rounded-full border border-secondary bg-surface-container-lowest px-3.5 py-1.5 text-xs text-secondary transition-colors hover:bg-secondary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                >
                  <Icon name="play_arrow" className="text-base" />
                  Listen to a summary of this page · {formatListenDuration(summary.summary.durationMs / 1000)}
                </button>
              ) : null}
              {/* The composer at rest offers the two starters of the chapter; the open dock adds "Book a call". */}
              {(composer || phoneRest ? prompts.filter((chip) => !chip.booking).slice(0, 2) : prompts).map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onChip(chip)}
                  tabIndex={hidden ? -1 : undefined}
                  disabled={isLoading && !chip.booking}
                  aria-label={chip.booking ? undefined : chip.ariaLabel ?? chip.label}
                  className={cn(
                    "shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs transition-colors hover:border-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary disabled:opacity-50",
                    chip.booking
                      ? "border-secondary text-secondary bg-surface-container-lowest"
                      : "border-outline-variant bg-surface-container text-on-surface",
                  )}
                >
                  {chip.booking ? <ExternalMark>{chip.label}</ExternalMark> : <>{chip.label}<span aria-hidden="true" className="ml-1.5">→</span></>}
                </button>
              ))}
              </div>
              {composer ? (
                <button
                  type="button"
                  onClick={minimise}
                  tabIndex={hidden ? -1 : undefined}
                  aria-label="Minimise Rose to the bar"
                  title="Minimise Rose to the bar"
                  className="-mr-2 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                >
                  <Icon name="remove" className="text-lg" />
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Once the starters are gone, "Book a call" stays reachable, quietly, just above the field, for the whole conversation. */}
          {open && !paused && hasConversation ? (
            <div className="-mb-1.5 mt-2 px-4 md:px-5">
              <button
                type="button"
                onClick={openBooking}
                className="inline-flex min-h-6 items-center rounded-sm text-meta text-on-surface-variant underline underline-offset-2 hover:text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
              >
                <ExternalMark>Book a call</ExternalMark>
              </button>
            </div>
          ) : null}
          {paused && open ? null : welcome.candidate ? (
            <RoseWelcome welcome={welcome} onOpen={() => setOpen(true)} />
          ) : (
          <>
          {quote && open ? (
            <div data-rose-quote className="mx-3 mt-3 flex items-start gap-2 rounded-lg border-l-2 border-secondary bg-secondary/5 py-1.5 pl-3 pr-1">
              <p className="min-w-0 flex-1 font-label text-[13px] leading-snug text-on-surface-variant">
                <span className="sr-only">Attached passage: </span>
                <span className="line-clamp-2">“{quote}”</span>
              </p>
              <button
                type="button"
                aria-label="Remove the attached passage"
                onClick={() => { setQuote(null); expandedInputRef.current?.focus(); }}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-secondary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
              >
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>
          ) : null}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onFree();
            }}
            // Open: the field sits in its own well (docs/rose-composer-ux.md, R1 to R5). At rest the bar itself is the field.
            // A phone at rest shows the same well, one line high: it reads as a field before anyone taps it.
            className={cn("flex gap-2", fieldOpen ? cn("rose-well mx-3 mb-2 items-end py-1.5 pl-2 pr-1.5", open ? "mt-3" : "mt-2.5") : phoneRest ? "rose-well mx-3 mb-2 mt-2.5 h-[52px] items-center py-0 pl-1.5 pr-1.5" : "rose-bar h-[52px] items-center px-3 py-0 md:h-[48px]")}
            // A click anywhere in the well, outside its buttons, puts the caret in the field.
            onMouseDown={(e) => {
              if ((e.target as HTMLElement).closest("button, textarea, input, a")) return;
              const f = (e.currentTarget as HTMLFormElement).querySelector<HTMLElement>("textarea, input[type=text]");
              if (f) { e.preventDefault(); f.focus(); }
            }}
          >
            {!open ? (
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label={reopenLabel}
                tabIndex={hidden ? -1 : 0}
                className={cn(
                  "ml-1 flex shrink-0 items-center gap-1.5 rounded-full text-xs text-secondary transition-colors hover:bg-secondary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary",
                  hasConversation ? "border border-secondary px-2.5 py-1" : "h-8 w-8 justify-center",
                )}
              >
                <CompassMark className={cn(hasConversation ? "h-4 w-4" : "h-6 w-6", "transition-transform duration-700 ease-out motion-reduce:transition-none", echo && "rotate-45")} />
                {hasConversation ? "Resume" : null}
              </button>
            ) : null}
            {fieldOpen && listening ? (
              // While listening: what is already typed and the final words in ink, the words still being recognised
              // faded, in real time (no typewriter). Screen readers hear the final words only.
              <div className="rose-field min-w-0 flex-1 whitespace-pre-wrap break-words px-2 py-1.5 text-base md:text-sm text-on-surface" data-rose-dictation>
                <span aria-hidden="true">
                  {[inputValue.trim(), dictation.live.final].filter(Boolean).join(" ")}
                  {dictation.live.interim ? <span className="rose-interim"> {dictation.live.interim}</span> : null}
                  {!inputValue.trim() && !dictation.live.final && !dictation.live.interim ? <span className="rose-interim">Listening…</span> : null}
                </span>
                <span className="sr-only" aria-live="polite">{dictation.live.final}</span>
              </div>
            ) : fieldOpen ? (
              <textarea
                ref={expandedInputRef}
                data-rose-bar={composer || undefined}
                tabIndex={hidden ? -1 : undefined}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  // Enter sends, Shift+Enter adds a line. Never while an IME is composing: there Enter confirms the word.
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    onFree();
                  }
                }}
                placeholder={quote && open ? "Ask about this passage" : composer ? restingPlaceholder : isTouch ? "Ask, or use your keyboard's mic" : "Ask Rose anything"}
                rows={1}
                aria-label="Message Rose"
                className="rose-field min-w-0 flex-1 resize-none bg-transparent px-2 py-1.5 text-base md:text-sm text-on-surface focus:outline-none"
                disabled={isLoading}
              />
            ) : paused ? (
              // Paused: the bar is an opener for the notice, not a text field.
              <button
                type="button"
                data-rose-bar
                onClick={() => setOpen(true)}
                tabIndex={hidden ? -1 : 0}
                className="flex-1 rounded-sm bg-transparent px-2 py-1.5 text-left text-sm text-on-surface-variant focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
              >
                Ask Rose anything
              </button>
            ) : (
              <input
                data-rose-bar
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  // Enter sends from the resting bar too (submit opens the dock). Calling it here, not through the form:
                  // opening the dock swaps this input for the textarea before the browser's implicit submit would run.
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    onFree();
                  }
                }}
                onClick={() => {
                  // On a touch screen, a tap on the bar opens the full dock and moves the caret to its field, which grows
                  // with a long dictated question. Synchronous, inside the tap, so the keyboard stays up on iOS.
                  if (!window.matchMedia?.("(pointer: coarse)").matches) return;
                  flushSync(() => setOpen(true));
                  expandedInputRef.current?.focus();
                }}
                placeholder={restingPlaceholder}
                aria-label="Message Rose"
                className="rose-field min-w-0 flex-1 text-ellipsis bg-transparent px-2 py-1.5 text-base md:text-sm text-on-surface focus:outline-none"
                tabIndex={hidden ? -1 : 0}
              />
            )}
            {fieldOpen && !paused && (dictation.status === "ready" || dictation.status === "preparing" || listening) ? (
              <>
                {/* The language switch lives in the open dock; the composer at rest dictates in the last language. */}
                {open ? <button
                  type="button"
                  onClick={dictation.switchLang}
                  disabled={listening}
                  tabIndex={hidden ? -1 : undefined}
                  aria-label={dictation.lang === "fr-FR" ? "Dictation in French. Switch to English" : "Dictation in English. Switch to French"}
                  className="h-9 shrink-0 rounded-full px-1.5 font-label text-meta text-on-surface-variant hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary disabled:opacity-60"
                >
                  {dictation.lang === "fr-FR" ? "FR" : "EN"}
                </button> : null}
                <button
                  type="button"
                  onClick={dictation.toggle}
                  disabled={dictation.status === "preparing" || isLoading}
                  tabIndex={hidden ? -1 : undefined}
                  aria-pressed={listening}
                  aria-label={listening ? "Stop dictation" : dictation.status === "preparing" ? "Preparing dictation" : "Dictate your question"}
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary motion-reduce:transition-none",
                    listening ? "bg-secondary/15 text-secondary" : "text-on-surface-variant hover:text-on-surface",
                    dictation.status === "preparing" && "opacity-60",
                  )}
                >
                  <Icon name={listening ? "stop" : "mic"} className="text-xl" />
                </button>
              </>
            ) : null}
            {paused ? null : <button
              type="submit"
              disabled={isLoading || listening || !inputValue.trim()}
              aria-label="Send message to Rose"
              tabIndex={hidden ? -1 : 0}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-on-secondary transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary disabled:opacity-40"
            >
              <Icon name="arrow_upward" className="text-lg" />
            </button>}
            {!open && isDesktop && minimised && !paused ? (
              <button
                type="button"
                data-rose-restore
                onClick={restore}
                tabIndex={hidden ? -1 : 0}
                aria-label="Show Rose's suggestions"
                title="Show Rose's suggestions"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
              >
                <Icon name="expand_less" className="text-lg" />
              </button>
            ) : null}
            {!fieldOpen ? (
              <kbd aria-label={isMac ? "Shortcut: Command K" : "Shortcut: Control K"} className="hidden shrink-0 rounded border border-outline-variant px-1.5 py-0.5 font-label text-meta text-on-surface-variant md:inline">
                {isMac ? "⌘K" : "Ctrl+K"}
              </kbd>
            ) : null}
          </form>
          </>
          )}
          {fieldOpen && (dictation.message || notice) ? (
            <p role="status" className="rose-legal px-4 pb-1 text-meta md:px-5">{dictation.message ?? notice}</p>
          ) : null}
          {/* Wherever the bar or the input is rendered (open or at rest), under it and on one line. */}
          <div className={cn("rose-legal whitespace-normal px-4 text-meta md:whitespace-nowrap md:px-5", paused && open ? "pt-3 pb-2.5" : fieldOpen ? "pb-2.5" : "pb-2")}>
            <p className="inline whitespace-nowrap">
              {isPhone ? ROSE_DATA_SHORT.phoneText : ROSE_DATA_SHORT.text} ·{" "}
              <Link
                to={ROSE_DATA_SHORT.href}
                tabIndex={hidden ? -1 : undefined}
                className="underline underline-offset-2 hover:text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary rounded-sm"
              >
                {ROSE_DATA_SHORT.linkLabel}
              </Link>
            </p>
            {" · "}
            {/* Page notes: Ivan writes them in Rose's voice. The button shows and hides them on every page. */}
            <button
              type="button"
              aria-pressed={notesOn}
              aria-describedby={notesHintId}
              tabIndex={hidden ? -1 : undefined}
              onClick={() => setRoseNotes(!notesOn)}
              className="underline underline-offset-2 hover:text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary rounded-sm"
            >
              {/* Phones show "Notes: on" so the line fits on one line (docs/rose-composer-ux.md, section 6); "Page" stays for
                  screen readers, and the full label is unchanged from md up. */}
              <span className="max-md:sr-only">Page </span><span className="max-md:capitalize">notes:</span> {notesOn ? "on" : "off"}
            </button>
            <span id={notesHintId} className="sr-only">Ivan writes the notes on the pages in Rose's voice. Her answers here are live.</span>
          </div>
        </div>
      </div>
    </>
  );
};

export default RoseDock;
