import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { readFileSync } from "node:fs";
import {
  RoseSelectionAsk,
  SELECTION_MAX_CHARS,
  eligibleSelection,
  passageQuestion,
  selectionPassage,
  splitPassageQuestion,
  selectionQuestion,
  wholeWordText,
} from "@/components/rose/RoseSelectionAsk";
import { RoseDock } from "@/components/rose/RoseDock";
import { resetRoseChat, setRoseOpen } from "@/components/rose/roseSession";

// Ask Rose about a passage: on a computer, a selection in the page shows "Ask Rose", "Explain" and "Rephrase". "Ask Rose"
// (or Cmd/Ctrl+K with a selection) turns the bar into a field under the passage; the other two send at once. The answer
// comes in the dock. The passage is always sent inside an ordinary question, so the data contract has one rule for both:
// questions are stored and masked.

beforeAll(() => {
  // jsdom does not lay text out: give ranges a box so the toolbar has somewhere to go.
  const rect = { x: 200, y: 300, top: 300, left: 200, bottom: 320, right: 500, width: 300, height: 20, toJSON: () => ({}) } as DOMRect;
  Range.prototype.getBoundingClientRect = () => rect;
  Range.prototype.getClientRects = () => [rect] as unknown as DOMRectList;
});
afterEach(() => { cleanup(); window.getSelection()?.removeAllRanges(); });

const select = (node: Node, start: number, end: number, endNode: Node = node) => {
  const r = document.createRange();
  r.setStart(node, start);
  r.setEnd(endNode, end);
  const sel = window.getSelection()!;
  sel.removeAllRanges();
  sel.addRange(r);
  return sel;
};

const PAGE = (
  <>
    <header><a href="/">Home link</a></header>
    <main>
      <p data-testid="prose">Rose lives in the page and answers from published sources.</p>
      <input data-testid="field" defaultValue="typed text here" />
      <div data-rose-dock><p data-testid="dock">An answer inside the dock.</p></div>
    </main>
  </>
);

describe("the passage and the question", () => {
  it("folds whitespace and keeps a short passage whole", () => {
    expect(selectionPassage("  one\n\n two\tthree ")).toBe("one two three");
  });

  it("cuts a long passage at a word and marks the cut", () => {
    const long = Array.from({ length: 200 }, (_, i) => `word${i}`).join(" ");
    const p = selectionPassage(long);
    expect(p.endsWith("…")).toBe(true);
    expect(p.length).toBeLessThanOrEqual(SELECTION_MAX_CHARS + 1);
    expect(long.startsWith(p.slice(0, -1))).toBe(true);
    expect(p.slice(0, -1)).toMatch(/word\d+$/);
  });

  it("quotes the passage after the request", () => {
    expect(selectionQuestion("explain", "the closed loop")).toBe("Explain this passage from the page: “the closed loop”");
    expect(selectionQuestion("rephrase", "the closed loop")).toBe("Rephrase this passage in plain words: “the closed loop”");
  });

  it("puts a typed question first and the attached passage on its own line", () => {
    expect(passageQuestion("  Why a closed loop? ", "the closed loop")).toBe("Why a closed loop?\n\nAbout this passage from the page: “the closed loop”");
  });

  it("reads a passage question back for display, and leaves other messages alone", () => {
    expect(splitPassageQuestion(passageQuestion("Why?", "the loop"))).toEqual({ question: "Why?", passage: "the loop" });
    expect(splitPassageQuestion(selectionQuestion("explain", "the loop"))).toEqual({ question: "Explain this passage", passage: "the loop" });
    expect(splitPassageQuestion(selectionQuestion("rephrase", "the loop"))).toEqual({ question: "Rephrase this passage in plain words", passage: "the loop" });
    expect(splitPassageQuestion("What has Ivan built?")).toBeNull();
    expect(splitPassageQuestion("Explain this passage from the page: unquoted")).toBeNull();
  });

  it("grows a selection that stops inside a word to the whole word", () => {
    render(<MemoryRouter>{PAGE}</MemoryRouter>);
    const text = screen.getByTestId("prose").firstChild!;
    // "ose lives in the pa" inside "Rose lives in the page".
    const sel = select(text, 1, 20);
    expect(sel.toString()).toBe("ose lives in the pa");
    expect(wholeWordText(sel.getRangeAt(0))).toBe("Rose lives in the page");
    // The visitor's own selection is unchanged.
    expect(sel.toString()).toBe("ose lives in the pa");
  });
});

describe("where a selection counts", () => {
  it("counts in the page's main content only", () => {
    render(<MemoryRouter>{PAGE}</MemoryRouter>);
    expect(eligibleSelection(select(screen.getByTestId("prose").firstChild!, 0, 4))?.text).toBe("Rose");
    expect(eligibleSelection(select(screen.getByText("Home link").firstChild!, 0, 4))).toBeNull();
    expect(eligibleSelection(select(screen.getByTestId("dock").firstChild!, 0, 9))).toBeNull();
  });

  it("ignores a single character and an empty selection", () => {
    render(<MemoryRouter>{PAGE}</MemoryRouter>);
    const text = screen.getByTestId("prose").firstChild!;
    expect(eligibleSelection(select(text, 4, 5))).toBeNull();
    expect(eligibleSelection(select(text, 3, 3))).toBeNull();
  });
});

describe("the toolbar", () => {
  const mount = (enabled: boolean, onAsk = vi.fn()) => {
    render(<MemoryRouter><RoseSelectionAsk enabled={enabled} onAsk={onAsk} />{PAGE}</MemoryRouter>);
    return { onAsk };
  };
  const release = async () => {
    await act(async () => {
      fireEvent.mouseUp(document);
      await new Promise((r) => setTimeout(r, 5));
    });
  };

  it("appears over a selection with Ask Rose, Explain and Rephrase; Explain sends one question", async () => {
    const { onAsk } = mount(true);
    select(screen.getByTestId("prose").firstChild!, 0, 22);
    await release();
    const bar = screen.getByRole("toolbar", { name: "Ask Rose about the selected passage" });
    expect(Array.from(bar.querySelectorAll("button")).map((b) => b.textContent)).toEqual(["Ask Rose", "Explain", "Rephrase"]);
    fireEvent.click(screen.getByRole("button", { name: "Explain" }));
    expect(onAsk).toHaveBeenCalledWith("Explain this passage from the page: “Rose lives in the page”");
    expect(window.getSelection()!.isCollapsed).toBe(true);
    expect(screen.queryByRole("toolbar")).toBeNull();
  });

  it("Ask Rose turns the bar into a field under the passage; the typed question goes with the passage", async () => {
    const { onAsk } = mount(true);
    select(screen.getByTestId("prose").firstChild!, 0, 22);
    await release();
    fireEvent.click(screen.getByRole("button", { name: "Ask Rose" }));
    await act(async () => { await new Promise((r) => requestAnimationFrame(() => r(null))); });
    expect(screen.queryByRole("toolbar")).toBeNull();
    const input = screen.getByRole("textbox", { name: "Ask Rose about the selected passage" });
    expect(document.activeElement).toBe(input);
    expect(input.getAttribute("placeholder")).toBe("Ask about this passage");
    expect(document.querySelector("[data-rose-selection]")!.getAttribute("data-mode")).toBe("field");
    // Nothing goes out for an empty field.
    expect((screen.getByRole("button", { name: "Send to Rose" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.submit(input.closest("form")!);
    expect(onAsk).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: "Where does she live?" } });
    fireEvent.submit(input.closest("form")!);
    expect(onAsk).toHaveBeenCalledWith(passageQuestion("Where does she live?", "Rose lives in the page"));
    expect(document.querySelector("[data-rose-selection]")).toBeNull();
  });

  it("Escape closes the field without sending", async () => {
    const { onAsk } = mount(true);
    select(screen.getByTestId("prose").firstChild!, 0, 4);
    await release();
    fireEvent.click(screen.getByRole("button", { name: "Ask Rose" }));
    const input = screen.getByRole("textbox", { name: "Ask Rose about the selected passage" });
    fireEvent.change(input, { target: { value: "draft" } });
    act(() => { fireEvent.keyDown(input, { key: "Escape" }); });
    expect(document.querySelector("[data-rose-selection]")).toBeNull();
    expect(onAsk).not.toHaveBeenCalled();
  });

  it("keeps the selection when the toolbar is pressed", async () => {
    mount(true);
    select(screen.getByTestId("prose").firstChild!, 0, 4);
    await release();
    const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    screen.getByRole("button", { name: "Rephrase" }).dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
  });

  it("closes on Escape and leaves the selection", async () => {
    mount(true);
    select(screen.getByTestId("prose").firstChild!, 0, 4);
    await release();
    act(() => { fireEvent.keyDown(document, { key: "Escape" }); });
    expect(screen.queryByRole("toolbar")).toBeNull();
    expect(window.getSelection()!.toString()).toBe("Rose");
  });

  it("stays away from the dock and when disabled (a phone, or Rose paused)", async () => {
    mount(true);
    select(screen.getByTestId("dock").firstChild!, 0, 9);
    await release();
    expect(screen.queryByRole("toolbar")).toBeNull();
    cleanup();
    mount(false);
    select(screen.getByTestId("prose").firstChild!, 0, 4);
    await release();
    expect(screen.queryByRole("toolbar")).toBeNull();
  });

  it("is mounted by the dock on a computer only, and never while Rose is paused or answering", () => {
    const dock = readFileSync("src/components/rose/RoseDock.tsx", "utf8");
    expect(dock).toContain("<RoseSelectionAsk enabled={isDesktop && !paused && !isLoading}");
  });
});

describe("in the dock", () => {
  const DESKTOP = "(min-width: 768px) and (hover: hover) and (pointer: fine)";
  class Observer { observe() {} unobserve() {} disconnect() {} }
  let fetchMock: ReturnType<typeof vi.fn>;
  const frames = () => act(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));

  const mountDock = async () => {
    fetchMock = vi.fn(async () => new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("IntersectionObserver", Observer);
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q === DESKTOP, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
    sessionStorage.clear();
    sessionStorage.setItem("rose_welcome", "seen");
    resetRoseChat("site");
    setRoseOpen(false);
    render(<MemoryRouter initialEntries={["/cv"]}><RoseDock roseStatus="live" />{PAGE}</MemoryRouter>);
    await frames();
  };
  afterEach(() => { vi.unstubAllGlobals(); setRoseOpen(false); });

  const sentTexts = () => fetchMock.mock.calls
    .map(([, init]) => (typeof init?.body === "string" ? init.body : ""))
    .filter((b) => b.includes("\"messages\""))
    .map((b) => { const m = JSON.parse(b).messages; return m[m.length - 1].parts.map((p: { text: string }) => p.text).join(""); });
  const passageField = () => screen.queryByRole("textbox", { name: "Ask Rose about the selected passage" });

  it("Cmd/Ctrl+K with a passage selected opens the field under it, not the dock", async () => {
    await mountDock();
    select(screen.getByTestId("prose").firstChild!, 0, 22);
    act(() => { fireEvent.keyDown(document.body, { key: "k", ctrlKey: true }); });
    await frames();
    expect(passageField()).not.toBeNull();
    expect(document.activeElement).toBe(passageField());
    expect(screen.queryByRole("button", { name: "Close Rose" })).toBeNull();
  });

  it("Cmd/Ctrl+K with nothing selected still opens the dock", async () => {
    await mountDock();
    act(() => { fireEvent.keyDown(document.body, { key: "k", metaKey: true }); });
    await frames();
    expect(passageField()).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Message Rose" }));
  });

  it("sends the question with the passage, and the bubble shows the question with a folded excerpt", async () => {
    await mountDock();
    select(screen.getByTestId("prose").firstChild!, 0, 22);
    await act(async () => { fireEvent.mouseUp(document); await new Promise((r) => setTimeout(r, 5)); });
    fireEvent.click(screen.getByRole("button", { name: "Ask Rose" }));
    fireEvent.change(passageField()!, { target: { value: "Where does she live?" } });
    await act(async () => { fireEvent.submit(passageField()!.closest("form")!); await new Promise((r) => setTimeout(r, 20)); });
    expect(sentTexts()).toEqual([passageQuestion("Where does she live?", "Rose lives in the page")]);
    const folded = document.querySelector("[data-rose-dock] details[data-rose-passage]") as HTMLDetailsElement;
    expect(folded).not.toBeNull();
    expect(folded.open).toBe(false);
    expect(folded.querySelector("summary")!.textContent).toBe("Passage: “Rose lives in the page”");
    expect(folded.parentElement!.textContent!.startsWith("Where does she live?")).toBe(true);
    expect(folded.parentElement!.textContent).not.toContain("About this passage from the page");
  });
});
