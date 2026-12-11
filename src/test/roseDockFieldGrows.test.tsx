import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MoodProvider } from "@/components/MoodProvider";
import { RoseDock, ROSE_FIELD_MAX_PX } from "@/components/rose/RoseDock";
import { resetRoseChat, setRoseOpen } from "@/components/rose/roseSession";

// jsdom has no layout: the content height is derived from the text, 24px per 40 characters.
const lineHeight = 24;
let scrollSpy: ReturnType<typeof vi.spyOn>;

class Observer { observe() {} unobserve() {} disconnect() {} }
beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
  localStorage.clear();
  sessionStorage.clear();
  sessionStorage.setItem("rose_welcome", "seen");
  resetRoseChat("site");
  scrollSpy = vi.spyOn(HTMLTextAreaElement.prototype, "scrollHeight", "get")
    .mockImplementation(function (this: HTMLTextAreaElement) { return Math.max(1, Math.ceil(this.value.length / 40)) * lineHeight; });
});
afterEach(() => { cleanup(); scrollSpy.mockRestore(); vi.unstubAllGlobals(); setRoseOpen(false); });

const field = () => screen.getByRole("textbox", { name: "Message Rose" }) as HTMLTextAreaElement;

describe("Rose dock: the open field grows with a long dictated sentence", () => {
  it("starts at one line, grows with the text, then scrolls past the cap", () => {
    setRoseOpen(true);
    render(<MemoryRouter initialEntries={["/cv"]}><MoodProvider><RoseDock roseStatus="live" /></MoodProvider></MemoryRouter>);
    expect(field().style.height).toBe(`${lineHeight}px`);
    expect(field().style.overflowY).toBe("hidden");

    fireEvent.change(field(), { target: { value: "x".repeat(120) } });
    expect(field().style.height).toBe(`${3 * lineHeight}px`);
    expect(field().style.overflowY).toBe("hidden");

    fireEvent.change(field(), { target: { value: "x".repeat(800) } });
    expect(field().style.height).toBe(`${ROSE_FIELD_MAX_PX}px`);
    expect(field().style.overflowY).toBe("auto");

    fireEvent.change(field(), { target: { value: "" } });
    expect(field().style.height).toBe(`${lineHeight}px`);
  });
});

describe("Rose dock: a tap on the resting bar opens the full dock on a touch screen", () => {
  const mountBar = (coarse: boolean) => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: coarse && q === "(pointer: coarse)", media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
    setRoseOpen(false);
    render(<MemoryRouter initialEntries={["/cv"]}><MoodProvider><RoseDock roseStatus="live" /></MoodProvider></MemoryRouter>);
  };

  it("swaps the bar for the growing field, focused, and keeps what was typed", () => {
    mountBar(true);
    fireEvent.change(field(), { target: { value: "Lore et Anima" } });
    expect(field().tagName).toBe("INPUT");
    fireEvent.click(field());
    expect(field().tagName).toBe("TEXTAREA");
    expect(document.activeElement).toBe(field());
    expect(field().value).toBe("Lore et Anima");
  });

  it("leaves the bar as it is with a mouse", () => {
    mountBar(false);
    fireEvent.click(field());
    expect(field().tagName).toBe("INPUT");
  });
});
