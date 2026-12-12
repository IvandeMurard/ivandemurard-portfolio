import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { UIMessage } from "ai";
import { MoodProvider } from "@/components/MoodProvider";
import { RoseDock } from "@/components/rose/RoseDock";
import { getRoseChat, resetRoseChat, setRoseOpen } from "@/components/rose/roseSession";
import { absoluteLinks, roseTranscript, transcriptDate, transcriptFileName } from "@/components/rose/roseTranscript";

describe("the conversation as Markdown", () => {
  it("makes site links absolute and leaves outside links alone", () => {
    const out = absoluteLinks("See [Aetherix](/aetherix#where-it-stands), [CV](/cv) and [GitHub](https://github.com/x).\n[1]: /journal/decision-ledger", "https://ivandemurard.com");
    expect(out).toContain("[Aetherix](https://ivandemurard.com/aetherix#where-it-stands)");
    expect(out).toContain("[CV](https://ivandemurard.com/cv)");
    expect(out).toContain("[GitHub](https://github.com/x)");
    expect(out).toContain("[1]: https://ivandemurard.com/journal/decision-ledger");
  });

  it("names the site, the page and the date, then each turn, and keeps Rose's formatting", () => {
    const md = roseTranscript({
      turns: [{ role: "user", text: "What is Lore?" }, { role: "assistant", text: "**Lore** is voice first.\n\n- capture\n- query" }, { role: "assistant", text: "  " }],
      origin: "https://ivandemurard.com", path: "/lore", date: new Date(2026, 11, 12),
    });
    expect(md.startsWith("# Conversation with Rose\n\nRose, Ivan's contextual agent · https://ivandemurard.com/lore · 12 Dec 2026\n\nRose's answers are written by an AI model: https://ivandemurard.com/privacy\n\n---\n\n")).toBe(true);
    expect(md).toContain("**You**\n\nWhat is Lore?\n\n**Rose**\n\n**Lore** is voice first.\n\n- capture\n- query\n");
    expect(md.match(/\*\*Rose\*\*/g)).toHaveLength(1);
    expect(md).not.toContain("—");
  });

  it("dates the file name and the header in the site's formats", () => {
    expect(transcriptFileName(new Date(2026, 0, 5))).toBe("rose-conversation-2026-01-05.md");
    expect(transcriptDate(new Date(2026, 8, 3))).toBe("3 Sep 2026");
  });
});

class Observer { observe() {} unobserve() {} disconnect() {} }
const msg = (role: "user" | "assistant", text: string, metadata?: Record<string, unknown>): UIMessage =>
  ({ id: crypto.randomUUID(), role, parts: [{ type: "text", text }], ...(metadata ? { metadata } : {}) }) as UIMessage;

describe("Rose dock: conversation options and Book a call, once a conversation exists", () => {
  let writeText: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", Observer);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    vi.stubGlobal("open", vi.fn());
    writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    sessionStorage.clear();
    sessionStorage.setItem("rose_welcome", "seen");
    resetRoseChat("site");
    getRoseChat("site").messages = [
      msg("user", "dim the lights", { rose_local_control: true }),
      msg("assistant", "Lights dimmed.", { rose_local_control: true }),
      msg("user", "What is Lore?"),
      msg("assistant", "Lore is voice first. See [Lore](/lore)."),
    ];
    setRoseOpen(true);
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); setRoseOpen(false); resetRoseChat("site"); });

  const mount = () => render(<MemoryRouter initialEntries={["/lore"]}><MoodProvider><RoseDock roseStatus="live" /></MoodProvider></MemoryRouter>);
  const openMenu = () => {
    const trigger = screen.getByRole("button", { name: "Conversation options" });
    // Opened from the keyboard: jsdom has no pointer events, and the menu must work without a mouse anyway.
    act(() => { trigger.focus(); });
    fireEvent.keyDown(trigger, { key: "Enter" });
  };

  it("copies the conversation as Markdown, without the site commands, and says so", async () => {
    mount();
    openMenu();
    await act(async () => { fireEvent.click(await screen.findByRole("menuitem", { name: "Copy conversation" })); });
    expect(writeText).toHaveBeenCalledTimes(1);
    const md = writeText.mock.calls[0][0] as string;
    expect(md).toContain("What is Lore?");
    expect(md).toContain(`[Lore](${window.location.origin}/lore)`);
    expect(md).not.toContain("dim the lights");
    expect(md).not.toContain("Lights dimmed.");
    expect(screen.getByRole("status")).toHaveTextContent("Conversation copied as Markdown.");
  });

  it("downloads a dated .md file", async () => {
    const createObjectURL = vi.fn(() => "blob:x");
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    mount();
    openMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "Download as Markdown" }));
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    expect((click.mock.contexts[0] as HTMLAnchorElement).download).toMatch(/^rose-conversation-\d{4}-\d{2}-\d{2}\.md$/);
    click.mockRestore();
  });

  it("New conversation asks first, then clears", async () => {
    mount();
    openMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "New conversation" }));
    expect(screen.getByRole("group", { name: "Confirm starting a new conversation" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Yes" }));
    expect(screen.queryByText("What is Lore?")).toBeNull();
  });

  it("keeps a quiet Book a call in the header, which opens the calendar", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: /Book a call/ }));
    expect(window.open).toHaveBeenCalledTimes(1);
  });

  it("shows neither before the first question", () => {
    resetRoseChat("site");
    mount();
    expect(screen.queryByRole("button", { name: "Conversation options" })).toBeNull();
    // The starter chip is the only Book a call then.
    expect(screen.getAllByText("Book a call")).toHaveLength(1);
  });
});
