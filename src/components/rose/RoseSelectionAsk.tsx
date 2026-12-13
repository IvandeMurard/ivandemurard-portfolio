import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { CompassMark } from "./CompassMark";

/**
 * Ask Rose about a passage: on a computer, selecting text in the page shows a small toolbar above it. "Ask Rose" attaches
 * the passage to the dock's field, for the visitor's own question; "Explain" and "Rephrase" send at once. Either way the
 * passage travels inside one ordinary question, so it is stored and masked like any typed question
 * (docs/rose-composer-ux.md, section 16). The browser's own context menu is untouched.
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

type Spot = { text: string; top: number; left: number; below: boolean };

/** The sticky header covers the top of the viewport: below this line the toolbar goes under the selection instead. */
const TOP_CLEARANCE = 96;
const TOOLBAR_HEIGHT = 44;
const GAP = 8;
const EDGE = 12;

const spotFor = (text: string, range: Range): Spot | null => {
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 || r.height > 0);
  const first = rects[0] ?? range.getBoundingClientRect();
  const box = range.getBoundingClientRect();
  if (!first || (box.width === 0 && box.height === 0)) return null;
  const below = first.top - TOOLBAR_HEIGHT - GAP < TOP_CLEARANCE;
  const last = rects[rects.length - 1] ?? box;
  const anchor = below ? last : first;
  const half = 100;
  const centre = Math.min(Math.max(anchor.left + anchor.width / 2, EDGE + half), window.innerWidth - EDGE - half);
  return {
    text,
    below,
    top: (below ? anchor.bottom + GAP : anchor.top - TOOLBAR_HEIGHT - GAP) + window.scrollY,
    left: centre + window.scrollX,
  };
};

export const RoseSelectionAsk = ({ enabled, onAsk, onAttach }: {
  enabled: boolean;
  /** Explain or Rephrase: the full question, sent at once. */
  onAsk: (question: string) => void;
  /** Ask Rose: the passage, attached to the field for the visitor's own question. */
  onAttach: (passage: string) => void;
}) => {
  const { pathname } = useLocation();
  const [spot, setSpot] = useState<Spot | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) { setSpot(null); return; }
    let timer = 0;
    const read = () => {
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
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") setSpot(null); };
    const onSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) setSpot(null);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (barRef.current?.contains(e.target as Node)) return;
      setSpot(null);
    };
    const onResize = () => setSpot(null);
    document.addEventListener("mouseup", read);
    document.addEventListener("keyup", onKeyUp);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("selectionchange", onSelectionChange);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mouseup", read);
      document.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("selectionchange", onSelectionChange);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onResize);
    };
  }, [enabled]);

  useEffect(() => { setSpot(null); }, [pathname]);

  if (!spot || typeof document === "undefined") return null;

  const ask = (action: SelectionAction) => {
    const text = spot.text;
    window.getSelection()?.removeAllRanges();
    setSpot(null);
    if (action === "ask") onAttach(selectionPassage(text));
    else onAsk(selectionQuestion(action, text));
  };

  return createPortal(
    <div
      ref={barRef}
      data-rose-selection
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
