import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MoodProvider } from "@/components/MoodProvider";
import { RoseDock } from "@/components/rose/RoseDock";
import { getRoseChat, resetRoseChat, selectRecent, setRoseOpen } from "@/components/rose/roseSession";
import { roseSiteCommand, runMusicCommand, type RecordControl } from "@/components/rose/roseLightCommand";

// The header record, as the dock sees it. Mocked: jsdom has no audio output.
const record = vi.hoisted(() => ({
  available: true, muted: true, volume: 0.55, track: 0,
  toggleMute: vi.fn(), setVolume: vi.fn(), nextTrack: vi.fn(),
}));
vi.mock("@/components/AmbienceProvider", async (orig) => ({
  ...(await orig<typeof import("@/components/AmbienceProvider")>()),
  useAmbienceOptional: () => record,
}));

class Observer { observe() {} unobserve() {} disconnect() {} }
beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
  localStorage.clear();
  sessionStorage.clear();
  sessionStorage.setItem("rose_welcome", "seen");
  resetRoseChat("site");
  Object.assign(record, { available: true, muted: true, volume: 0.55, track: 0 });
  record.toggleMute.mockClear(); record.setVolume.mockClear(); record.nextTrack.mockClear();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); setRoseOpen(false); });

const chatCalls = () => vi.mocked(fetch).mock.calls.filter(([url]) => String(url).includes("rose-chat")).length;

describe("Rose site commands: what is recognised", () => {
  it.each([
    ["Dim the lights", { kind: "mood", mood: "dusk" }],
    ["Switch to light mode", { kind: "mood", mood: "day" }],
    ["Dusk mode", { kind: "mood", mood: "dusk" }],
    ["Passe en mode crépuscule", { kind: "mood", mood: "dusk" }],
    ["Mode jour", { kind: "mood", mood: "day" }],
    ["peux tu activer le mode jour ?", { kind: "mood", mood: "day", lang: "fr" }],
    ["Active le mode sombre", { kind: "mood", mood: "dusk", lang: "fr" }],
    ["Pouvez-vous passer au mode nuit ?", { kind: "mood", mood: "dusk", lang: "fr" }],
    ["Bascule sur le mode clair", { kind: "mood", mood: "day", lang: "fr" }],
    ["Allumez la lumière", { kind: "mood", mood: "day", lang: "fr" }],
    ["Éteins la lumière", { kind: "mood", mood: "dusk", lang: "fr" }],
    ["Le mode crépuscule", { kind: "mood", mood: "dusk", lang: "fr" }],
    ["Enable dark mode", { kind: "mood", mood: "dusk", lang: "en" }],
    ["Could you turn on day mode?", { kind: "mood", mood: "day", lang: "en" }],
    ["Switch to dusk", { kind: "mood", mood: "dusk", lang: "en" }],
    ["Play the record", { kind: "music", action: { kind: "play" } }],
    ["Put on some music please", { kind: "music", action: { kind: "play" } }],
    ["Mets la musique", { kind: "music", action: { kind: "play" } }],
    ["Peux-tu lancer le disque ?", { kind: "music", action: { kind: "play" } }],
    ["Pause the music", { kind: "music", action: { kind: "pause" } }],
    ["Arrête la musique", { kind: "music", action: { kind: "pause" } }],
    ["Next record", { kind: "music", action: { kind: "next" } }],
    ["Disque suivant", { kind: "music", action: { kind: "next" } }],
    ["Volume up", { kind: "music", action: { kind: "louder" } }],
    ["Monte le son", { kind: "music", action: { kind: "louder" } }],
    ["Turn the music down", { kind: "music", action: { kind: "quieter" } }],
    ["Baisse le volume", { kind: "music", action: { kind: "quieter" } }],
    ["Set the volume to 30%", { kind: "music", action: { kind: "volume", percent: 30 } }],
    ["Volume à 80 %", { kind: "music", action: { kind: "volume", percent: 80 } }],
  ])("%s", (text, expected) => expect(roseSiteCommand(text)).toMatchObject(expected));

  it.each([
    "What music is playing on the site?",
    "Pourquoi la musique ?",
    "Could Rose dim the lights?",
    "Comment allumer la lumière dans Aetherix ?",
    "Play the record and tell me about Aetherix",
    "Light",
    "Day",
    "Record",
    "Volume 150",
    "Do not play the music",
    "Jour",
    "Le jour",
    "Pourquoi le mode jour ?",
    "Is there a dark mode?",
    "Explique le mode crépuscule",
  ])("leaves a question or an ambiguous text to Rose: %s", (text) => expect(roseSiteCommand(text)).toBeNull());
});

describe("Rose site commands: what they do", () => {
  const control = (over: Partial<RecordControl> = {}): RecordControl => ({
    available: true, muted: true, volume: 0.55, toggleMute: vi.fn(), setVolume: vi.fn(), nextTrack: vi.fn(), nextTitle: "Odetta, ATCQ Tribute", ...over,
  });

  it("plays and pauses, and says when there is nothing to change", () => {
    const off = control();
    expect(runMusicCommand({ kind: "play" }, "en", off)).toBe("The record is on.");
    expect(off.toggleMute).toHaveBeenCalledTimes(1);
    const on = control({ muted: false });
    expect(runMusicCommand({ kind: "play" }, "fr", on)).toBe("Le disque tourne déjà.");
    expect(on.toggleMute).not.toHaveBeenCalled();
    expect(runMusicCommand({ kind: "pause" }, "fr", on)).toBe("Le disque est arrêté.");
    expect(on.toggleMute).toHaveBeenCalledTimes(1);
  });

  it("changes the volume within 0 to 100%, and says when the record is off", () => {
    const on = control({ muted: false, volume: 0.95 });
    expect(runMusicCommand({ kind: "louder" }, "en", on)).toBe("Volume at 100%.");
    expect(on.setVolume).toHaveBeenCalledWith(1);
    expect(runMusicCommand({ kind: "volume", percent: 30 }, "fr", control())).toBe("Volume à 30 %. Le disque est arrêté.");
  });

  it("names the next record, and answers plainly when the record is not available", () => {
    expect(runMusicCommand({ kind: "next" }, "en", control())).toBe("Next record: Odetta, ATCQ Tribute.");
    expect(runMusicCommand({ kind: "play" }, "en", control({ available: false }))).toBe("The record is not available right now.");
    expect(runMusicCommand({ kind: "play" }, "fr", null)).toBe("Le disque n'est pas disponible pour le moment.");
  });
});

describe("Rose dock", () => {
  const mount = (open: boolean) => {
    setRoseOpen(open);
    render(<MemoryRouter initialEntries={["/cv"]}><MoodProvider><RoseDock roseStatus="live" /></MoodProvider></MemoryRouter>);
  };

  it("starts the header record on 'Play the record', with no model call and out of model history", () => {
    mount(true);
    fireEvent.change(screen.getByRole("textbox", { name: "Message Rose" }), { target: { value: "Play the record" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message to Rose" }));
    expect(record.toggleMute).toHaveBeenCalledTimes(1);
    expect(screen.getByText("The record is on.")).toBeTruthy();
    expect(chatCalls()).toBe(0);
    expect(selectRecent(getRoseChat("site").messages)).toEqual([]);
  });

  it("sends with Enter from the resting bar, in one keypress", () => {
    mount(false);
    const bar = screen.getByRole("textbox", { name: "Message Rose" });
    fireEvent.change(bar, { target: { value: "Monte le son" } });
    fireEvent.keyDown(bar, { key: "Enter" });
    expect(record.setVolume).toHaveBeenCalledWith(0.7);
    expect(screen.getByText("Volume à 70 %. Le disque est arrêté.")).toBeTruthy();
  });

  it("sends a question with Enter from the resting bar too", async () => {
    mount(false);
    const bar = screen.getByRole("textbox", { name: "Message Rose" });
    fireEvent.change(bar, { target: { value: "What has Ivan built?" } });
    fireEvent.keyDown(bar, { key: "Enter" });
    await waitFor(() => expect(getRoseChat("site").messages.some((m) => m.role === "user")).toBe(true));
  });

  it("does not send while an IME is composing, and Shift+Enter in the open dock does not send", () => {
    mount(false);
    const bar = screen.getByRole("textbox", { name: "Message Rose" });
    fireEvent.change(bar, { target: { value: "Play the record" } });
    fireEvent.keyDown(bar, { key: "Enter", isComposing: true });
    expect(record.toggleMute).not.toHaveBeenCalled();
    cleanup();
    mount(true);
    const field = screen.getByRole("textbox", { name: "Message Rose" });
    fireEvent.change(field, { target: { value: "Play the record" } });
    fireEvent.keyDown(field, { key: "Enter", shiftKey: true });
    expect(record.toggleMute).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: "Enter" });
    expect(record.toggleMute).toHaveBeenCalledTimes(1);
  });
});

