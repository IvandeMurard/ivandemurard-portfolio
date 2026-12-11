import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { UIMessage } from "ai";
import { ListenProvider } from "@/components/listen/ListenProvider";
import { RoseDock } from "@/components/rose/RoseDock";
import { LISTEN_ANSWERS_ENABLED } from "@/components/rose/listen/listenClient";
import { getRoseChat, resetRoseChat, setRoseOpen } from "@/components/rose/roseSession";

vi.mock("@/components/rose/roseEvents", async (orig) => ({ ...(await orig<typeof import("@/components/rose/roseEvents")>()), logRoseEvent: vi.fn() }));

class NoopObserver { observe() {} unobserve() {} disconnect() {} }

/**
 * Answers read aloud are paused since 11 Dec 2026 (docs/rose-listen.md, "Before switching answers back on").
 * No mock here: the real flag drives the dock. The page summaries stay offered.
 */
describe("Listen under answers is paused", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.stubGlobal("IntersectionObserver", NoopObserver);
    vi.stubGlobal("ResizeObserver", NoopObserver);
  });
  afterEach(() => { void getRoseChat("test"); vi.unstubAllGlobals(); });

  const factual: UIMessage = {
    id: "f1", role: "assistant", parts: [{ type: "text", text: "Answer f1." }],
    metadata: { rose_sig: "s", rose_issued_at: Date.now(), rose_register: "factual" },
  };

  it("the flag is off", () => {
    expect(LISTEN_ANSWERS_ENABLED).toBe(false);
  });

  const mountRose = (messages: UIMessage[]) => {
    const chat = resetRoseChat("test");
    chat.messages = messages;
    setRoseOpen(true);
    return render(<MemoryRouter initialEntries={["/rose"]}><ListenProvider><RoseDock roseStatus="live" /></ListenProvider></MemoryRouter>);
  };

  it("shows no Listen button under a signed factual answer on /rose, and keeps the written answer", () => {
    mountRose([{ id: "u1", role: "user", parts: [{ type: "text", text: "What is built?" }] }, factual]);
    expect(screen.getByText("Answer f1.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^(Listen|Pause|Replay)$/ })).toBeNull();
  });

  it("keeps the summary starter question on /rose", () => {
    mountRose([]);
    expect(screen.getByRole("button", { name: /^Listen to a summary of this page · / })).toBeTruthy();
  });
});
