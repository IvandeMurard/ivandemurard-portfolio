import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { Icon } from "@/components/ui/Icon";
import { CompassMark } from "./CompassMark";

/**
 * Ask Rose about a passage: on a computer, selecting text in the page shows a small toolbar above it. "Ask Rose" (or
 * Cmd/Ctrl+K with a selection) turns it into a field under the passage, which stays highlighted, for the visitor's own
 * question; "Explain" and "Rephrase" send at once. The answer comes in the dock. Either way the passage travels inside
 * one ordinary question, so it is stored and masked like any typed question (docs/rose-composer-ux.md, section 16).
 * The browser's own context menu is untouched.
 */

/** The longest passage sent, in characters: longer selections are cut at a word and end with an ellipsis. */
export const SELECTION_MAX_CHARS = 500;
const SELECTION_MIN_CHARS = 2;

export type SelectionAction = "ask" | "explain" | "rephrase";

export const SELECTION_ACTIONS: { action: SelectionAction; label: string }[] = [
  { action: "ask", label: "Ask Rose" },
  { action: "explain", label: "Explain" },
  { action: "rephrase", label: "Rephrase" },
];

/** The passage as sent: whitespace folded, cut at a word past SELECTION_MAX_CHARS. */
export const selectionPassage = (raw: string): string => {
  const text = raw.replace(/\s+/g, " ").trim();
  if (text.length <= SELECTION_MAX_CHARS) return text;
  const cut = text.slice(0, SELECTION_MAX_CHARS);
  const space = cut.lastIndexOf(" ");
  return `${(space > SELECTION_MAX_CHARS * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/, "")}…`;
};

/** The question the dock sends and shows for a one-click action: the request, then the passage in quotes. */
export const selectionQuestion = (action: Exclude<SelectionAction, "ask">, raw: string): string => {
  const passage = selectionPassage(raw);
  return action === "explain"
    ? `Explain this passage from the page: “${passage}”`
    : `Rephrase this passage in plain words: “${passage}”`;
};

/** A typed question with a passage attached: the question first, then the passage on its own line. */
export const passageQuestion = (question: string, passage: string): string =>
  `${question.trim()}\n\nAbout this passage from the page: “${passage}”`;

const ABOUT = "About this passage from the page: ";
const ONE_CLICK: { prefix: string; question: string }[] = [
  { prefix: "Explain this passage from the page: ", question: "Explain this passage" },
  { prefix: "Rephrase this passage in plain words: ", question: "Rephrase this passage in plain words" },
];

/**
 * A question sent from a selection, read back for display: the request, and the passage apart, so the visitor's bubble
 * can show the question with a short excerpt that opens on click. Null for any other message.
 */
export const splitPassageQuestion = (text: string): { question: string; passage: string } | null => {
  const quoted = (s: string) => (s.startsWith("“") && s.endsWith("”") && s.length > 2 ? s.slice(1, -1) : null);
  const at = text.lastIndexOf(`\n\n${ABOUT}`);
  if (at > 0) {
    const passage = quoted(text.slice(at + 2 + ABOUT.length));
    return passage ? { question: text.slice(0, at), passage } : null;
  }
  for (const { prefix, question } of ONE_CLICK) {
    if (!text.startsWith(prefix)) continue;
    const passage = quoted(text.slice(prefix.length));
    return passage ? { question, passage } : null;
  }
  return null;
};

/** The visitor's bubble for a message: plain text, or the question with its passage folded under a short excerpt. */
export const PassageBubbleText = ({ text }: { text: string }) => {
  const split = splitPassageQuestion(text);
  if (!split) return <>{text}</>;
  const excerpt = split.passage.length > 60 ? `${split.passage.slice(0, 60).replace(/\s+\S*$/, "")}…` : split.passage;
  return (
    <>
      {split.question}
      <details data-rose-passage className="mt-1.5 font-label text-[13px] text-on-surface-variant">
        <summary className="cursor-pointer rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary">
          Passage: “{excerpt}”
        </summary>
        <p className="mt-1 whitespace-normal">“{split.passage}”</p>
      </details>
    </>
  );
};

/** Where a selection counts: the page's main content, never a field, the dock, or a part that opts out. */
const EXCLUDED = "input, textarea, select, [contenteditable=''], [contenteditable='true'], [data-rose-dock], [data-rose-selection], [data-rose-no-select]";

const anchorElement = (node: Node | null): Element | null =>
  node ? (node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement) : null;

/**
 * The selected text grown to whole words: a drag that stops inside a word sends the word, not a fragment of it.
 * The visitor's selection itself is left as it is.
 */
export const wholeWordText = (range: Range): string => {
  const r = range.cloneRange();
  const word = /[\p{L}\p{N}'’-]/u;
  const { startContainer: sc, endContainer: ec } = r;
  if (sc.nodeType === Node.TEXT_NODE) {
    const t = sc.textContent ?? "";
    let i = r.startOffset;
    while (i > 0 && word.test(t[i - 1]) && word.test(t[i] ?? "")) i--;
    r.setStart(sc, i);
  }
  if (ec.nodeType === Node.TEXT_NODE) {
    const t = ec.textContent ?? "";
    let j = r.endOffset;
    while (j < t.length && word.test(t[j]) && j > 0 && word.test(t[j - 1])) j++;
    r.setEnd(ec, j);
  }
  return r.toString().replace(/\s+/g, " ").trim();
};

export const eligibleSelection = (sel: Selection | null): { text: string; range: Range } | null => {
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
  const range = sel.getRangeAt(0);
  const text = wholeWordText(range);
  if (text.length < SELECTION_MIN_CHARS) return null;
  for (const node of [range.commonAncestorContainer, sel.anchorNode, sel.focusNode]) {
    const el = anchorElement(node);
    if (!el || !el.closest("main") || el.closest(EXCLUDED)) return null;
  }
  return { text, range };
};

type Spot = { text: string; range: Range; top: number; left: number; below: boolean; fieldTop: number; fieldLeft: number };

/** The sticky header covers the top of the viewport: below this line the toolbar goes under the selection instead. */
const TOP_CLEARANCE = 96;
const TOOLBAR_HEIGHT = 44;
const GAP = 8;
const EDGE = 12;
const FIELD_HALF = 220;

const spotFor = (text: string, range: Range): Spot | null => {
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 || r.height > 0);
  const first = rects[0] ?? range.getBoundingClientRect();
  const box = range.getBoundingClientRect();
  if (!first || (box.width === 0 && box.height === 0)) return null;
  const below = first.top - TOOLBAR_HEIGHT - GAP < TOP_CLEARANCE;
  const last = rects[rects.length - 1] ?? box;
  const anchor = below ? last : first;
  const clamp = (x: number, half: number) => Math.min(Math.max(x, EDGE + half), window.innerWidth - EDGE - half);
  return {
    text,
    range: range.cloneRange(),
    below,
    top: (below ? anchor.bottom + GAP : anchor.top - TOOLBAR_HEIGHT - GAP) + window.scrollY,
    left: clamp(anchor.left + anchor.width / 2, 100) + window.scrollX,
    // The field always sits under the passage, where the eye finishes reading it.
    fieldTop: last.bottom + GAP + window.scrollY,
    fieldLeft: clamp(last.left + last.width / 2, Math.min(FIELD_HALF, window.innerWidth / 2 - EDGE)) + window.scrollX,
  };
};

/** The passage stays marked while the field has the focus (a selection cannot survive focus moving into a field). */
const HIGHLIGHT = "rose-passage";
type HighlightRegistry = { set: (name: string, h: unknown) => void; delete: (name: string) => void };
const registry = (): HighlightRegistry | null =>
  typeof CSS !== "undefined" ? ((CSS as unknown as { highlights?: HighlightRegistry }).highlights ?? null) : null;
const mark = (range: Range | null) => {
  const r = registry();
  const H = (window as unknown as { Highlight?: new (...ranges: Range[]) => unknown }).Highlight;
  if (!r) return;
  if (range && H) r.set(HIGHLIGHT, new H(range));
  else r.delete(HIGHLIGHT);
};

export const RoseSelectionAsk = ({ enabled, onAsk }: {
  enabled: boolean;
  /** The full question, passage included, sent at once to the dock. */
  onAsk: (question: string) => void;
}) => {
  const { pathname } = useLocation();
  const [spot, setSpot] = useState<Spot | null>(null);
  const [mode, setMode] = useState<"bar" | "field">("bar");
  const [draft, setDraft] = useState("");
  const barRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const close = () => { setSpot(null); setMode("bar"); setDraft(""); };

  const openField = (found: Spot) => {
    modeRef.current = "field";
    setSpot(found);
    setMode("field");
    setDraft("");
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  useEffect(() => {
    if (!enabled) { close(); return; }
    let timer = 0;
    const read = (e?: Event) => {
      if (modeRef.current === "field") return;
      if (e && barRef.current?.contains(e.target as Node)) return;
      window.clearTimeout(timer);
      // After the browser has settled the selection (a double click selects a word on mouseup).
      timer = window.setTimeout(() => {
        const found = eligibleSelection(window.getSelection());
        setSpot(found ? spotFor(found.text, found.range) : null);
      }, 0);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Escape") return;
      if (e.shiftKey || e.key === "Shift" || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a")) read();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (modeRef.current === "field" || barRef.current)) {
        // The field closes first; the dock, if open, stays as it is.
        if (modeRef.current === "field") e.stopPropagation();
        close();
        return;
      }
      // Cmd/Ctrl+K with a passage selected asks about the passage, under it; without one the dock opens as before.
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && modeRef.current === "bar") {
        const found = eligibleSelection(window.getSelection());
        const at = found ? spotFor(found.text, found.range) : null;
        if (!at) return;
        e.preventDefault();
        e.stopPropagation();
        openField(at);
      }
    };
    const onSelectionChange = () => {
      if (modeRef.current === "field") return;
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) setSpot(null);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (barRef.current?.contains(e.target as Node)) return;
      close();
    };
    const onResize = () => close();
    document.addEventListener("mouseup", read);
    document.addEventListener("keyup", onKeyUp);
    // Capture: ahead of the dock's own Cmd/Ctrl+K, which listens on the window.
    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("selectionchange", onSelectionChange);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mouseup", read);
      document.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("selectionchange", onSelectionChange);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  useEffect(() => { close(); }, [pathname]);

  // The passage keeps its mark while the field is open.
  useEffect(() => {
    mark(spot && mode === "field" ? spot.range : null);
    return () => mark(null);
  }, [spot, mode]);

  if (!spot || typeof document === "undefined") return null;

  const ask = (action: SelectionAction) => {
    if (action === "ask") {
      window.getSelection()?.removeAllRanges();
      openField(spot);
      return;
    }
    const text = spot.text;
    window.getSelection()?.removeAllRanges();
    close();
    onAsk(selectionQuestion(action, text));
  };

  const send = () => {
    const question = draft.trim();
    if (!question) return;
    const text = spot.text;
    close();
    onAsk(passageQuestion(question, selectionPassage(text)));
  };

  if (mode === "field") {
    return createPortal(
      <div
        ref={barRef}
        data-rose-selection
        data-mode="field"
        style={{ top: spot.fieldTop, left: spot.fieldLeft }}
        className="absolute z-[60] w-[min(440px,calc(100vw-24px))] -translate-x-1/2 print:hidden"
      >
        <form
          onSubmit={(e) => { e.preventDefault(); send(); }}
          className="rose-chips-in flex h-12 items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest py-1 pl-3.5 pr-1.5 text-on-surface shadow-lg shadow-primary/10"
        >
          <CompassMark className="h-5 w-5 shrink-0 text-secondary" />
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Ask Rose about the selected passage"
            placeholder="Ask about this passage"
            maxLength={1000}
            className="rose-field min-w-0 flex-1 bg-transparent px-1 font-label text-[15px] text-on-surface focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Send to Rose"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-on-secondary transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary disabled:opacity-40"
          >
            <Icon name="arrow_upward" className="text-lg" />
          </button>
        </form>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div
      ref={barRef}
      data-rose-selection
      data-mode="bar"
      data-below={spot.below ? "true" : "false"}
      style={{ top: spot.top, left: spot.left }}
      className="absolute z-[60] -translate-x-1/2 print:hidden"
      // Keep the selection: a press on the toolbar must not collapse it before the click.
      onMouseDown={(e) => e.preventDefault()}
    >
      <div
        role="toolbar"
        aria-label="Ask Rose about the selected passage"
        className="rose-chips-in flex h-11 items-center gap-0.5 rounded-full border border-outline-variant bg-surface-container-lowest py-1 pl-3 pr-1 text-on-surface shadow-lg shadow-primary/10"
      >
        <CompassMark className="mr-0.5 h-4 w-4 shrink-0 text-secondary" />
        {SELECTION_ACTIONS.map(({ action, label }, i) => (
          <span key={action} className="flex items-center">
          {i === 1 ? <span aria-hidden="true" className="mx-1 h-5 w-px bg-outline-variant" /> : null}
          <button
            type="button"
            data-rose-selection-action={action}
            aria-keyshortcuts={action === "ask" ? "Control+K Meta+K" : undefined}
            onClick={() => ask(action)}
            className="h-9 rounded-full px-3 font-label text-[13px] font-semibold text-primary transition-colors hover:bg-surface-container-high focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
          >
            {label}
          </button>
          </span>
        ))}
      </div>
    </div>,
    document.body,
  );
};

export default RoseSelectionAsk;
