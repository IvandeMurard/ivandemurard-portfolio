import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { RoseDock } from "@/components/rose/RoseDock";
import { getRosePrompts, HOME_ROSE_COMPASS_PROMPTS } from "@/content/rosePrompts";
import { resetRoseChat, setRoseOpen } from "@/components/rose/roseSession";

class NoopObserver { observe() {} unobserve() {} disconnect() {} }
let fetchMock: ReturnType<typeof vi.fn>;
const fire = (type: string, detail?: unknown) => act(() => {
  window.dispatchEvent(new CustomEvent(type, detail === undefined ? undefined : { detail }));
});
const frames = async () => { await act(async () => { await new Promise((resolve) => setTimeout(resolve, 60)); }); };

beforeEach(() => {
  fetchMock = vi.fn(async () => new Response("{}", { status: 500 }));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("IntersectionObserver", NoopObserver);
  vi.stubGlobal("ResizeObserver", NoopObserver);
  window.sessionStorage.clear();
  resetRoseChat("home-compass-test");
  setRoseOpen(true);
  render(<MemoryRouter initialEntries={["/"]}><RoseDock roseStatus="live" /></MemoryRouter>);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  setRoseOpen(false);
});

describe("homepage Rose compass starters", () => {
  it("keeps the two approved questions and their grounded messages exact", () => {
    expect(HOME_ROSE_COMPASS_PROMPTS).toEqual([
      expect.objectContaining({
        label: "Why build an assistant into a portfolio?",
        message: "Why did Ivan build an assistant directly into his portfolio?",
      }),
      expect.objectContaining({
        label: "What do you refuse to answer?",
        message: "What are your guardrails, and what do you refuse to answer?",
      }),
      expect.objectContaining({ label: "Book a call", booking: true }),
    ]);
    expect(JSON.stringify(HOME_ROSE_COMPASS_PROMPTS)).not.toContain("\u2014");
  });

  it("shows the compass questions without replacing the homepage defaults or submitting anything", async () => {
    await frames();
    fetchMock.mockClear();
    fire("rose:ask", { prompts: HOME_ROSE_COMPASS_PROMPTS });
    await frames();

    expect(screen.getByRole("button", { name: "Why build an assistant into a portfolio?" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "What do you refuse to answer?" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Book a call/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Show me what's shipped" })).toBeNull();
    expect(getRosePrompts("/").map((prompt) => prompt.label)).toEqual([
      "Show me what's shipped",
      "What's real, what's sandbox?",
      "Book a call",
    ]);
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("rose-chat"))).toBe(false);
  });

  it("restores the homepage defaults after closing and opening Rose generically", async () => {
    await frames();
    fire("rose:ask", { prompts: HOME_ROSE_COMPASS_PROMPTS });
    await frames();
    fireEvent.click(screen.getAllByRole("button", { name: "Close Rose" }).at(-1)!);
    fire("rose:open");
    await frames();

    expect(screen.getByRole("button", { name: "Show me what's shipped" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "What's real, what's sandbox?" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Why build an assistant into a portfolio?" })).toBeNull();
  });

  it("sends the full grounded question only when the visitor selects its chip", async () => {
    await frames();
    fire("rose:ask", { prompts: HOME_ROSE_COMPASS_PROMPTS });
    await frames();
    fireEvent.click(screen.getByRole("button", { name: "Why build an assistant into a portfolio?" }));
    await frames();

    expect(screen.getByText("Why did Ivan build an assistant directly into his portfolio?")).toBeTruthy();
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("rose-chat"))).toBe(true);
  });
});
