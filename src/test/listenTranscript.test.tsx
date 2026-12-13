import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { readFileSync } from "node:fs";
import { ListenRow } from "@/components/listen/ListenRow";
import { ListenProvider, useListen, type ListenControls } from "@/components/listen/ListenProvider";
import { LISTEN_SUMMARIES } from "@/content/listenSummaries";
import { LISTEN_PARAGRAPH_STARTS, displayParagraphs } from "@/content/listenParagraphs";
import { splitWords } from "@/components/rose/listen/listenAlign";

// The transcript under a Listen row: paragraphs the eye can take in, a Hide button at the top right, and a text that
// follows the voice. The paragraph breaks are display only: the validated text, its hash and the audio stay as they are.

vi.mock("@/components/rose/roseEvents", async (orig) => ({ ...(await orig<object>()), logRoseEvent: vi.fn() }));

class FakeAudio {
  static last: FakeAudio;
  currentTime = 0; paused = true; preload = ""; volume = 1; muted = false; playbackRate = 1; src = "";
  onplay: (() => void) | null = null; onpause: (() => void) | null = null; onended: (() => void) | null = null; ontimeupdate: (() => void) | null = null;
  constructor(src?: string) { this.src = src ?? ""; if (src?.startsWith("/listen/")) FakeAudio.last = this; }
  play() { this.paused = false; this.onplay?.(); return Promise.resolve(); }
  pause() { this.paused = true; this.onpause?.(); }
}

/** A host that ignores HTTP Range (the published site, for /listen/*.mp3): Chrome sends any jump on the file back to 0:00. */
class UnseekableAudio extends FakeAudio {
  constructor(src?: string) {
    super(src);
    // Defined on the instance: the base class's own currentTime field would shadow an accessor on the prototype.
    let t = 0;
    Object.defineProperty(this, "currentTime", { get: () => t, set: (v: number) => { t = this.src.startsWith("blob:") ? v : 0; } });
  }
}

const take = JSON.parse(readFileSync("public/listen/rose.json", "utf8")) as { words: { start: number }[] };

beforeEach(() => {
  vi.stubGlobal("Audio", FakeAudio);
  vi.stubGlobal("fetch", vi.fn(async (url: string) =>
    url === "/listen/rose.json" ? new Response(JSON.stringify(take), { status: 200 }) : new Response("not found", { status: 404 })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

let ctl: ListenControls;
const Probe = () => { ctl = useListen(); return null; };
const mount = () => render(
  <MemoryRouter initialEntries={["/rose"]}><ListenProvider><Probe /><ListenRow slug="rose" /></ListenProvider></MemoryRouter>,
);
const tick = async (ms: number) => { FakeAudio.last.currentTime = ms / 1000; await act(async () => { FakeAudio.last.ontimeupdate?.(); }); };

const rose = LISTEN_SUMMARIES.rose;
const parts = displayParagraphs("rose", rose);
const starts = LISTEN_PARAGRAPH_STARTS.rose;
const firstWordOf = (i: number) => parts.slice(0, i).reduce((n, p) => n + splitWords(p).length, 0);

describe("The transcript's paragraphs", () => {
  it("Rose's single-block text shows as six paragraphs, broken before each listed start, and gives the text back word for word", () => {
    expect(rose.text).not.toMatch(/\n/);
    expect(parts).toHaveLength(starts.length + 1);
    starts.forEach((start, i) => expect(parts[i + 1].startsWith(start), start).toBe(true));
    expect(parts.join(" ")).toBe(rose.text);
  });

  it("a text with its own blank lines keeps them, and nothing else", () => {
    for (const slug of ["harnesses-graders-closed-loops", "one-text-three-readers"]) {
      const s = LISTEN_SUMMARIES[slug];
      expect(LISTEN_PARAGRAPH_STARTS[slug]).toBeUndefined();
      expect(displayParagraphs(slug, s)).toEqual(s.text.split(/\n{2,}/));
    }
  });

  it("are set at 15 px in the sans, out of the site's large reading serif", () => {
    const { container } = mount();
    const ps = [...container.querySelectorAll("[data-listen-text] p")];
    expect(ps).toHaveLength(6);
    for (const p of ps) expect(p.className).toMatch(/\bfont-label\b.*\btext-\[15px\]/);
  });
});

describe("Hide, at the top right of the transcript", () => {
  it("sits in the header row, next to the Listen summary heading, folds the transcript and hands focus back to Transcript", () => {
    const { container } = mount();
    const details = container.querySelector("details")!;
    details.open = true;
    const hide = screen.getByRole("button", { name: "Hide the transcript" });
    expect(hide.parentElement?.querySelector("h2")?.textContent).toBe("Listen summary");
    fireEvent.click(hide);
    expect(details.open).toBe(false);
    expect(document.activeElement).toBe(details.querySelector("summary"));
  });
});

describe("The transcript follows the voice", () => {
  it("gives each paragraph its start time, from the recorded take, as a 'Play from' button", async () => {
    mount();
    await waitFor(() => expect(screen.getAllByRole("button", { name: /^Play from / })).toHaveLength(6));
    const labels = screen.getAllByRole("button", { name: /^Play from / }).map((b) => b.getAttribute("aria-label"));
    expect(labels[0]).toBe("Play from 0:00");
    parts.forEach((_, i) => {
      const s = Math.round(take.words[firstWordOf(i)].start / 1000);
      expect(labels[i]).toBe(`Play from ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
    });
  });

  it("a time starts the reading at that paragraph's first word, even before anything was playing", async () => {
    mount();
    const buttons = await screen.findAllByRole("button", { name: /^Play from / });
    fireEvent.click(buttons[2]);
    await waitFor(() => expect(ctl.phase).toBe("ready"));
    await waitFor(() => expect(FakeAudio.last.currentTime).toBe(take.words[firstWordOf(2)].start / 1000));
    expect(FakeAudio.last.paused).toBe(false);
  });

  it("keeps the paragraph being read in full ink and softens the others; a click on a paragraph jumps there", async () => {
    const { container } = mount();
    await screen.findAllByRole("button", { name: /^Play from / });
    fireEvent.click(screen.getByRole("button", { name: "Play the summary" }));
    await waitFor(() => expect(ctl.phase).toBe("ready"));
    await tick(take.words[firstWordOf(3)].start + 50);
    const active = container.querySelector("[data-listen-paragraph][data-active]");
    expect(active?.getAttribute("data-listen-paragraph")).toBe("3");
    expect(active?.querySelector("p")?.className).toContain("text-[color:var(--listen-ink)]");
    expect(container.querySelector('[data-listen-paragraph="0"] p')?.className).toContain("text-[color:var(--listen-soft)]");

    fireEvent.click(container.querySelector('[data-listen-paragraph="1"] p')!);
    expect(FakeAudio.last.currentTime).toBe(take.words[firstWordOf(1)].start / 1000);
  });

  it("at rest, nothing is softened", async () => {
    const { container } = mount();
    await screen.findAllByRole("button", { name: /^Play from / });
    expect(container.querySelector("[data-active]")).toBeNull();
    for (const p of container.querySelectorAll("[data-listen-text] p")) expect(p.className).toContain("text-[color:var(--listen-ink)]");
  });
});

describe("A jump still lands when the host ignores Range requests", () => {
  it("reads the take again as a local file and jumps there, still playing", async () => {
    vi.stubGlobal("Audio", UnseekableAudio);
    const created: string[] = [];
    URL.createObjectURL = vi.fn(() => { created.push("blob:take"); return "blob:take"; });
    URL.revokeObjectURL = vi.fn();
    vi.stubGlobal("fetch", vi.fn(async (url: string) =>
      url === "/listen/rose.json" ? new Response(JSON.stringify(take), { status: 200 })
        : url === "/listen/rose.mp3" ? new Response(new Uint8Array(16), { status: 200, headers: { "content-type": "audio/mpeg" } })
          : new Response("not found", { status: 404 })));
    const { container } = mount();
    await screen.findAllByRole("button", { name: /^Play from / });
    fireEvent.click(screen.getByRole("button", { name: "Play the summary" }));
    await waitFor(() => expect(ctl.phase).toBe("ready"));
    fireEvent.click(container.querySelector('[data-listen-paragraph="4"] p')!);
    const target = take.words[firstWordOf(4)].start / 1000;
    await waitFor(() => expect(FakeAudio.last.src).toBe("blob:take"));
    expect(FakeAudio.last.currentTime).toBe(target);
    expect(FakeAudio.last.paused).toBe(false);
    expect(created).toHaveLength(1);
  });
});
