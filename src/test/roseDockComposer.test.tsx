import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MoodProvider } from "@/components/MoodProvider";
import { RoseDock } from "@/components/rose/RoseDock";
import { MINIMISED_KEY, resetRoseChat, setRoseOpen } from "@/components/rose/roseSession";
import { getRosePrompts } from "@/content/rosePrompts";

// On a computer, at rest, the dock is the composer (docs/rose-composer-ux.md, section 8). Phones keep the bar.
const DESKTOP = "(min-width: 768px) and (hover: hover) and (pointer: fine)";
class Observer { observe() {} unobserve() {} disconnect() {} }

const mount = (desktop: boolean) => {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: desktop && q === DESKTOP, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  return render(<MemoryRouter initialEntries={["/cv"]}><MoodProvider><RoseDock roseStatus="live" /></MoodProvider></MemoryRouter>);
};
const frame = () => act(() => new Promise<void>((r) => requestAnimationFrame(() => r())));
const field = () => screen.getByRole("textbox", { name: "Message Rose" });
const starters = getRosePrompts("/cv").filter((p) => !p.booking);

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
  sessionStorage.clear();
  sessionStorage.setItem("rose_welcome", "seen");
  resetRoseChat("site");
  setRoseOpen(false);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); setRoseOpen(false); });

describe("Rose dock: the composer at rest, on a computer", () => {
  it("shows the page's two starters with an arrow, the field in its well, and no booking chip, header or shortcut", () => {
    mount(true);
    expect(field().tagName).toBe("TEXTAREA");
    expect(field().closest("form")?.className).toContain("rose-well");
    for (const s of starters.slice(0, 2)) expect(screen.getByRole("button", { name: s.ariaLabel ?? s.label }).textContent).toContain("→");
    expect(screen.queryByText("Book a call")).toBeNull();
    expect(screen.queryByText("Ivan's contextual agent")).toBeNull();
    expect(screen.queryByText("Ctrl+K")).toBeNull();
    expect(screen.getByRole("button", { name: "Minimise Rose to the bar" })).toBeInTheDocument();
  });

  it("'–' minimises it to the bar for this tab, focus on the restore button; restore brings it back, focused", async () => {
    const { unmount } = mount(true);
    fireEvent.click(screen.getByRole("button", { name: "Minimise Rose to the bar" }));
    await frame();
    expect(field().tagName).toBe("INPUT");
    expect(screen.queryByRole("button", { name: starters[0].ariaLabel ?? starters[0].label })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Show Rose's suggestions" }));
    expect(sessionStorage.getItem(MINIMISED_KEY)).toBe("1");

    // Another page of the same tab: still minimised, and focus in the bar does not bring the starters back.
    unmount();
    mount(true);
    expect(field().tagName).toBe("INPUT");
    act(() => { field().focus(); });
    expect(screen.queryByRole("button", { name: starters[0].ariaLabel ?? starters[0].label })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Show Rose's suggestions" }));
    await frame();
    expect(field().tagName).toBe("TEXTAREA");
    expect(document.activeElement).toBe(field());
    expect(sessionStorage.getItem(MINIMISED_KEY)).toBeNull();
  });

  it("opening the dock keeps the same field, its text and its focus", async () => {
    mount(true);
    const before = field();
    act(() => { before.focus(); });
    fireEvent.change(before, { target: { value: "Lore et Anima" } });
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    await frame();
    expect(screen.getByText("Ivan's contextual agent")).toBeInTheDocument();
    expect(field()).toBe(before);
    expect((field() as HTMLTextAreaElement).value).toBe("Lore et Anima");
    expect(document.activeElement).toBe(before);
    expect(screen.getByText("Book a call")).toBeInTheDocument();
  });

  it("a click anywhere in the well, outside its buttons, puts the caret in the field", () => {
    mount(true);
    fireEvent.mouseDown(field().closest("form")!);
    expect(document.activeElement).toBe(field());
  });
});

// A phone has its own resting dock (docs/rose-composer-ux.md, section 14): the field in its well, one line high, and
// the chapter's two starters in one row once the reader stops scrolling. Before Ivan's decision of 12 Dec 2026 a phone
// kept a bare bar with no starters until focus; this block replaces that test.
describe("Rose dock: at rest, on a phone", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const chip = (s: (typeof starters)[number]) => screen.queryByRole("button", { name: s.ariaLabel ?? s.label });

  it("shows the field in its well, one line, with no minimise button", () => {
    mount(false);
    expect(field().tagName).toBe("INPUT");
    expect(field().closest("form")?.className).toContain("rose-well");
    expect(screen.queryByRole("button", { name: "Minimise Rose to the bar" })).toBeNull();
  });

  it("offers the two starters, in one row, once the reader is still, and folds them away when the page scrolls", () => {
    mount(false);
    expect(chip(starters[0])).toBeNull();
    act(() => { vi.advanceTimersByTime(1300); });
    for (const s of starters.slice(0, 2)) expect(chip(s)).toBeInTheDocument();
    expect(chip(starters[0])?.parentElement?.className).toContain("flex-nowrap");
    expect(screen.queryByText("Book a call")).toBeNull();
    act(() => { window.dispatchEvent(new Event("scroll")); });
    expect(chip(starters[0])).toBeNull();
    act(() => { vi.advanceTimersByTime(1300); });
    expect(chip(starters[0])).toBeInTheDocument();
  });
});
