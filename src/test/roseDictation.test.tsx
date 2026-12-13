import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MoodProvider } from "@/components/MoodProvider";
import { RoseDock } from "@/components/rose/RoseDock";
import { resetRoseChat, setRoseOpen } from "@/components/rose/roseSession";
import { DICTATION_MESSAGES } from "@/components/rose/useDictation";

// A fake on-device SpeechRecognition: jsdom has no microphone. Each test sets what the browser offers.
const fake = vi.hoisted(() => ({
  availability: "available" as string,
  install: vi.fn(async () => true),
  withAvailable: true,
  instances: [] as Array<{
    lang: string; processLocally?: boolean; continuous: boolean; interimResults: boolean;
    start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; abort: ReturnType<typeof vi.fn>;
    onresult: ((e: unknown) => void) | null; onerror: ((e: unknown) => void) | null; onend: (() => void) | null;
  }>,
}));
const record = vi.hoisted(() => ({ available: true, muted: false, volume: 0.55, toggleMute: vi.fn(), setVolume: vi.fn(), nextTrack: vi.fn(), track: 0 }));
vi.mock("@/components/AmbienceProvider", async (orig) => ({
  ...(await orig<typeof import("@/components/AmbienceProvider")>()),
  useAmbienceOptional: () => record,
}));

class FakeRecognition {
  lang = ""; processLocally?: boolean; continuous = false; interimResults = false;
  onresult: ((e: unknown) => void) | null = null; onerror: ((e: unknown) => void) | null = null; onend: (() => void) | null = null;
  start = vi.fn(); abort = vi.fn();
  stop = vi.fn(() => this.onend?.());
  constructor() { fake.instances.push(this as never); }
}
const installFake = () => {
  const Ctor = FakeRecognition as unknown as Record<string, unknown>;
  if (fake.withAvailable) {
    Ctor.available = vi.fn(async () => fake.availability);
    Ctor.install = fake.install;
  } else {
    delete Ctor.available;
    delete Ctor.install;
  }
  vi.stubGlobal("SpeechRecognition", Ctor);
};
const result = (items: Array<[string, boolean]>, resultIndex = 0) => ({
  resultIndex,
  results: items.map(([t, isFinal]) => Object.assign([{ transcript: t }], { isFinal })),
});

let touch = false;
class Observer { observe() {} unobserve() {} disconnect() {} }
beforeEach(() => {
  touch = false;
  Object.assign(fake, { availability: "available", withAvailable: true, instances: [] });
  fake.install.mockReset().mockResolvedValue(true);
  Object.assign(record, { muted: false, volume: 0.55 });
  record.setVolume.mockClear();
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: touch && /coarse/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  localStorage.clear();
  sessionStorage.clear();
  sessionStorage.setItem("rose_welcome", "seen");
  resetRoseChat("site");
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); setRoseOpen(false); });

const mount = () => {
  setRoseOpen(true);
  render(<MemoryRouter initialEntries={["/cv"]}><MoodProvider><RoseDock roseStatus="live" /></MoodProvider></MemoryRouter>);
};
const mic = () => screen.queryByRole("button", { name: /Dictate your question|Stop dictation|Preparing dictation/ });
const chatCalls = () => vi.mocked(fetch).mock.calls.filter(([url]) => String(url).includes("rose-chat")).length;

describe("Rose dictation: shown only where the browser recognises speech on the device", () => {
  it("no microphone without the Web Speech API", async () => {
    mount();
    await act(async () => {});
    expect(mic()).toBeNull();
  });

  it("no microphone where only cloud recognition exists (no on-device check)", async () => {
    fake.withAvailable = false; installFake(); mount();
    await act(async () => {});
    expect(mic()).toBeNull();
  });

  it("when on-device recognition turns out unavailable for the language, says so and hides the microphone", async () => {
    fake.availability = "unavailable"; installFake(); mount();
    await waitFor(() => expect(mic()).not.toBeNull());
    fireEvent.click(mic()!);
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe(DICTATION_MESSAGES.unavailable));
    expect(fake.instances).toHaveLength(0);
    expect(mic()).toBeNull();
  });

  it("does not ask the browser anything until the microphone is clicked", async () => {
    installFake(); mount();
    await waitFor(() => expect(mic()).not.toBeNull());
    expect((globalThis as unknown as { SpeechRecognition: { available: ReturnType<typeof vi.fn> } }).SpeechRecognition.available).not.toHaveBeenCalled();
  });

  it("no microphone on a phone, which keeps its keyboard's microphone, and the placeholder says so", async () => {
    touch = true; installFake(); mount();
    await act(async () => {});
    expect(mic()).toBeNull();
    expect(screen.getByRole("textbox", { name: "Message Rose" }).getAttribute("placeholder")).toBe("Ask, or use your keyboard's mic");
  });
});

describe("Rose dictation: listening", () => {
  it("asks for on-device recognition, shows interim text faded, puts the final text in the field, and sends nothing", async () => {
    installFake(); mount();
    await waitFor(() => expect(mic()).not.toBeNull());
    fireEvent.click(mic()!);
    await waitFor(() => expect(fake.instances).toHaveLength(1));
    const r = fake.instances[0];
    expect(r.processLocally).toBe(true);
    expect(r.start).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Stop dictation" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Send message to Rose" })).toHaveProperty("disabled", true);

    act(() => r.onresult!(result([["Lore et Anima", false]])));
    const shown = document.querySelector("[data-rose-dictation]")!;
    expect(shown.querySelector(".rose-interim")?.textContent).toContain("Lore et Anima");

    act(() => r.onresult!(result([["Lore et Anima, c'est le même projet ?", true]])));
    fireEvent.click(screen.getByRole("button", { name: "Stop dictation" }));
    await waitFor(() => expect((screen.getByRole("textbox", { name: "Message Rose" }) as HTMLTextAreaElement).value).toBe("Lore et Anima, c'est le même projet ?"));
    expect(chatCalls()).toBe(0);
    expect(screen.getByRole("button", { name: "Send message to Rose" })).toHaveProperty("disabled", false);
  });

  it("adds the dictated text after what was already typed", async () => {
    installFake(); mount();
    await waitFor(() => expect(mic()).not.toBeNull());
    fireEvent.change(screen.getByRole("textbox", { name: "Message Rose" }), { target: { value: "Bonjour." } });
    fireEvent.click(mic()!);
    await waitFor(() => expect(fake.instances).toHaveLength(1));
    act(() => fake.instances[0].onresult!(result([["Où en est Tacet ?", true]])));
    act(() => fake.instances[0].onend!());
    await waitFor(() => expect((screen.getByRole("textbox", { name: "Message Rose" }) as HTMLTextAreaElement).value).toBe("Bonjour. Où en est Tacet ?"));
  });

  it("Escape stops listening", async () => {
    installFake(); mount();
    await waitFor(() => expect(mic()).not.toBeNull());
    fireEvent.click(mic()!);
    await waitFor(() => expect(fake.instances).toHaveLength(1));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(fake.instances[0].stop).toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole("button", { name: "Dictate your question" })).toBeTruthy());
  });

  it("lowers the record while listening, then puts it back", async () => {
    installFake(); mount();
    await waitFor(() => expect(mic()).not.toBeNull());
    fireEvent.click(mic()!);
    await waitFor(() => expect(record.setVolume).toHaveBeenCalledWith(0.15));
    act(() => fake.instances[0].onend!());
    await waitFor(() => expect(record.setVolume).toHaveBeenLastCalledWith(0.55));
  });

  it("downloads the on-device model on first use, and hides the microphone if it cannot", async () => {
    fake.availability = "downloadable"; fake.install.mockResolvedValue(false); installFake(); mount();
    await waitFor(() => expect(mic()).not.toBeNull());
    fireEvent.click(mic()!);
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe(DICTATION_MESSAGES.unavailable));
    expect(fake.install).toHaveBeenCalledWith({ langs: [expect.stringMatching(/^(fr-FR|en-US)$/)], processLocally: true });
    expect(fake.instances).toHaveLength(0);
    expect(mic()).toBeNull();
  });

  it("says so plainly when microphone access is refused", async () => {
    installFake(); mount();
    await waitFor(() => expect(mic()).not.toBeNull());
    fireEvent.click(mic()!);
    await waitFor(() => expect(fake.instances).toHaveLength(1));
    act(() => { fake.instances[0].onerror!({ error: "not-allowed" }); fake.instances[0].onend!(); });
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe(DICTATION_MESSAGES.refused));
  });

  it("switches the dictation language between French and English", async () => {
    installFake(); mount();
    await waitFor(() => expect(mic()).not.toBeNull());
    const langButton = screen.getByRole("button", { name: /^Dictation in / });
    const before = langButton.textContent;
    fireEvent.click(langButton);
    await waitFor(() => expect(screen.getByRole("button", { name: /^Dictation in / }).textContent).not.toBe(before));
  });
});
