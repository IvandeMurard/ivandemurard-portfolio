import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useMood } from "./MoodProvider";
import { MusicOutput } from "@/lib/musicOutput";
import { TRACKS, nextTrackIndex } from "@/content/tracks";
import { DUCK_GAIN, SEGUE, nextRecordDue, secondsLeft, segueStage } from "@/lib/radioSegue";

/**
 * AmbienceProvider
 *
 * Plays a soundtrack bound to the day/dusk mood toggle:
 *  - day  → /audio/day.mp3   (smooth Brazilian downtempo register)
 *  - dusk → /audio/dusk.mp3  (instrumental hip hop, Odetta "ATCQ Tribute")
 *
 * Playback rules:
 *  - Off by default. First play requires a user gesture (browser policy + tasteful default).
 *  - Mute state persisted in localStorage.
 *  - When the user unmutes, the current mood's track fades in.
 *  - Switching mood while unmuted crossfades between tracks.
 *  - If a track file is missing (404 / decode error), the control hides itself gracefully.
 */

type AmbienceContextValue = {
  /** True when the user has explicitly muted (or never unmuted yet). */
  muted: boolean;
  /** True when both audio elements are confirmed available. Hide the UI when false. */
  available: boolean;
  /** True while another sound (Rose reading aloud) holds the record. Not persisted: `muted` is untouched, so the record comes back as it was. */
  suspended: boolean;
  setSuspended: (s: boolean) => void;
  /** Toggle mute. First call also acts as the user-gesture unlock. */
  toggleMute: () => void;
  /** Playback rate, 1 = nominal. Pitch follows speed (no timestretch). */
  pitch: number;
  setPitch: (p: number) => void;
  volume: number;
  setVolume: (v: number) => void;
  /** Index in TRACKS of the record on the platter. */
  track: number;
  /** Change the record (plays it when the music is on). */
  nextTrack: () => void;
};

const AmbienceContext = createContext<AmbienceContextValue | undefined>(undefined);

const STORAGE_KEY = "ambience-muted";
const FADE_MS = 800;
const TARGET_VOLUME = 0.55;
export const PITCH_RANGE = 0.08;
const VOLUME_KEY = "ambience-volume";
/** The radio voice has its own output, after the records. */
const VOICE = TRACKS.length;
export const AMBIENCE_SRC = TRACKS[0].src;

const readInitialVolume = (): number => {
  try {
    const v = Number(window.localStorage.getItem(VOLUME_KEY));
    if (window.localStorage.getItem(VOLUME_KEY) !== null && Number.isFinite(v)) return Math.max(0, Math.min(1, v));
  } catch {
    // ignore
  }
  return TARGET_VOLUME;
};

const readInitialMuted = (): boolean => {
  if (typeof window === "undefined") return true;
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    if (v === "false") return false;
  } catch {
    // ignore
  }
  return true; // default: muted
};

/** HEAD-check a static asset. Returns true if it responds 200-299. */
const checkAvailable = async (url: string) => {
  try {
    const res = await fetch(url, { method: "HEAD" });
    return res.ok;
  } catch {
    return false;
  }
};

export const AmbienceProvider = ({ children }: { children: ReactNode }) => {
  const { mood } = useMood();
  const [muted, setMuted] = useState<boolean>(() => readInitialMuted());
  const [available, setAvailable] = useState<boolean>(false);
  const [suspended, setSuspended] = useState(false);
  const [pitch, setPitchState] = useState(1);
  const [volume, setVolumeState] = useState(() => (typeof window === "undefined" ? TARGET_VOLUME : readInitialVolume()));
  const volumeRef = useRef(volume);
  const outputRef = useRef<MusicOutput | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [track, setTrack] = useState(0);
  const trackRef = useRef(0);
  trackRef.current = track;
  const elementsRef = useRef<HTMLAudioElement[]>([]);
  const voiceRef = useRef<HTMLAudioElement | null>(null);
  /** True while the music sits under the radio voice. */
  const duckedRef = useRef(false);
  /** The record the voice is closing, while a radio link is running. */
  const segueRef = useRef<{ from: number; timer: number | null; talking: boolean; handed: boolean } | null>(null);
  const liveRef = useRef(false);
  liveRef.current = !muted && !suspended;

  const musicLevel = () => volumeRef.current * (duckedRef.current ? DUCK_GAIN : 1);

  /** Stop the radio link: the voice goes quiet and the music comes back up. Returns the record it was closing if that one had already ended. */
  const cancelSegue = useCallback((): number | null => {
    const segue = segueRef.current;
    if (!segue) return null;
    segueRef.current = null;
    if (segue.timer !== null) window.clearTimeout(segue.timer);
    duckedRef.current = false;
    const voice = voiceRef.current;
    outputRef.current?.level(VOICE, 0, 0.2);
    if (voice) { voice.pause(); try { voice.currentTime = 0; } catch { /* not loaded yet */ } }
    const closing = elementsRef.current[segue.from];
    return !segue.handed && closing?.ended ? segue.from : null;
  }, []);

  /** The voice comes in over the dipped music. */
  const startVoice = useCallback(() => {
    const segue = segueRef.current;
    const voice = voiceRef.current;
    const output = outputRef.current;
    if (!segue || !voice || !output) return;
    segue.timer = null;
    try { voice.currentTime = 0; } catch { /* not loaded yet */ }
    output.level(VOICE, volumeRef.current, 0.05);
    segue.talking = true;
    void Promise.resolve(voice.play()).catch(() => {
      // No voice: the music comes back and the records simply follow each other.
      if (cancelSegue() !== null) setTrack((t) => nextTrackIndex(t));
      else outputRef.current?.level(trackRef.current, volumeRef.current, SEGUE.duckSeconds);
    });
  }, [cancelSegue]);

  const ctxClass = () => window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  // One audio element per record, nothing downloads until the first play (preload none).
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    const elements = TRACKS.map((t, i) => {
      const el = new Audio();
      el.src = t.src;
      el.preload = "none";
      el.volume = 0;
      // At the end of a side, the next record drops in, unless the radio voice is still talking: it hands over itself.
      el.onended = () => {
        if (trackRef.current !== i) return;
        if (segueRef.current?.from === i && segueRef.current.talking) return;
        cancelSegue();
        setTrack(nextTrackIndex(i));
      };
      if (t.outro) {
        el.ontimeupdate = () => {
          if (trackRef.current !== i || !liveRef.current || el.paused) return;
          const left = secondsLeft(el);
          const voice = voiceRef.current;
          // Fetch the voice shortly before it is needed, never at page load.
          if (voice && left <= 45 && voice.preload !== "auto") { voice.preload = "auto"; voice.load?.(); }
          if (segueRef.current || !voice || segueStage(left) === "play") return;
          duckedRef.current = true;
          outputRef.current?.level(i, volumeRef.current * DUCK_GAIN, SEGUE.duckSeconds);
          const wait = Math.max(0, left - SEGUE.voiceLead) * 1000;
          segueRef.current = { from: i, talking: false, handed: false, timer: window.setTimeout(startVoice, wait) };
        };
      }
      return el;
    });
    elementsRef.current = elements;
    const outro = TRACKS.find((t) => t.outro)?.outro;
    const voice = outro ? new Audio() : null;
    if (voice && outro) {
      voice.src = outro;
      voice.preload = "none";
      voice.volume = 0;
      voice.ontimeupdate = () => {
        const segue = segueRef.current;
        if (!segue || segue.handed || !nextRecordDue(secondsLeft(voice))) return;
        // The next record starts under the last words, still dipped.
        segue.handed = true;
        const next = nextTrackIndex(segue.from);
        const el = elements[next];
        if (el) { try { el.currentTime = 0; } catch { /* not loaded yet */ } }
        setTrack(next);
      };
      voice.onended = () => {
        const segue = segueRef.current;
        if (!segue) return;
        segueRef.current = null;
        duckedRef.current = false;
        outputRef.current?.level(VOICE, 0, 0);
        if (!segue.handed) setTrack(nextTrackIndex(segue.from));
        else if (liveRef.current) outputRef.current?.level(trackRef.current, volumeRef.current, SEGUE.duckSeconds);
      };
      voice.onerror = () => {
        if (!segueRef.current) return;
        if (cancelSegue() !== null) setTrack((t) => nextTrackIndex(t));
        else if (liveRef.current) outputRef.current?.level(trackRef.current, volumeRef.current, SEGUE.duckSeconds);
      };
    }
    voiceRef.current = voice;
    const outputs = voice ? [...elements, voice] : elements;
    try {
      const Ctx = ctxClass();
      outputRef.current = new MusicOutput(Ctx ? new Ctx() : null, outputs);
      setUnlocked(true);
    } catch {
      setMuted(true);
    }
    Promise.all(TRACKS.map((t) => checkAvailable(t.src))).then((ok) => {
      if (!cancelled) setAvailable(ok.every(Boolean));
    });
    return () => {
      cancelled = true;
      cancelSegue();
      elements.forEach((el) => el.pause());
      voice?.pause();
      voiceRef.current = null;
      outputRef.current?.close();
      outputRef.current = null;
      elementsRef.current = [];
    };
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEY, muted ? "true" : "false"); } catch { /* ignore */ }
  }, [muted]);

  // Play the current record, silence the others, fade to mute.
  useEffect(() => {
    if (!available || !unlocked) return;
    const output = outputRef.current;
    const elements = elementsRef.current;
    const current = elements[track];
    if (!output || !current) return;
    let cancelled = false;
    elements.forEach((el, i) => { if (i !== track) { output.level(i, 0, 0); el.pause(); } });
    if (muted || suspended) {
      // Silence interrupts the radio link; if the record had already ended, the next one waits on the platter.
      const closed = cancelSegue();
      if (closed !== null && closed === track) { setTrack(nextTrackIndex(closed)); return; }
      output.level(track, 0, FADE_MS / 1000);
      const timer = window.setTimeout(() => current.pause(), FADE_MS);
      return () => window.clearTimeout(timer);
    }
    void output.resume().then(() => current.play()).then(() => {
      if (!cancelled) output.level(track, musicLevel(), FADE_MS / 1000);
    }).catch(() => { if (!cancelled) setMuted(true); });
    return () => { cancelled = true; };
  }, [mood, muted, suspended, available, unlocked, track]);

  useEffect(() => {
    volumeRef.current = volume;
    try { window.localStorage.setItem(VOLUME_KEY, String(volume)); } catch { /* ignore */ }
    if (!muted && !suspended) {
      outputRef.current?.level(trackRef.current, musicLevel(), 0.03);
      if (segueRef.current?.talking) outputRef.current?.level(VOICE, volume, 0.03);
    }
  }, [volume, muted, suspended]);

  // Analog pitch: speed and key move together, like a real platter.
  useEffect(() => {
    elementsRef.current.forEach((el) => {
      const a = el as HTMLAudioElement & { mozPreservesPitch?: boolean; webkitPreservesPitch?: boolean };
      a.preservesPitch = false;
      a.mozPreservesPitch = false;
      a.webkitPreservesPitch = false;
      el.playbackRate = pitch;
    });
  }, [pitch, available]);

  const toggleMute = useCallback(() => {
    const elements = elementsRef.current;
    const current = elements[trackRef.current];
    if (!current) return;
    try {
      const Ctx = ctxClass();
      outputRef.current ??= new MusicOutput(Ctx ? new Ctx() : null, voiceRef.current ? [...elements, voiceRef.current] : elements);
      // Both calls happen during the tap, before React effects or promises, for iOS gesture policy.
      void outputRef.current.resume().catch(() => setMuted(true));
      if (muted && !suspended) {
        outputRef.current.needleDrop(volumeRef.current);
        void current.play().catch(() => setMuted(true));
        // The other records are cleared for later inside the same tap too, silent, so a side can follow another without a new tap on a phone.
        elements.forEach((el, i) => {
          if (i === trackRef.current) return;
          void Promise.resolve(el.play()).then(() => {
            if (trackRef.current === i) return;
            el.pause();
            try { el.currentTime = 0; } catch { /* not loaded yet */ }
          }).catch(() => {});
        });
        // The radio voice is cleared for later inside the same tap (iOS only lets a sound start from a gesture); it stays silent here.
        const voice = voiceRef.current;
        if (voice && !segueRef.current) {
          void Promise.resolve(voice.play()).then(() => { if (!segueRef.current?.talking) voice.pause(); }).catch(() => {});
        }
      }
      setUnlocked(true);
    } catch {
      setMuted(true);
      return;
    }
    setMuted((m) => !m);
  }, [muted, suspended]);

  const nextTrack = useCallback(() => {
    // Changing the record by hand cuts the radio link short.
    cancelSegue();
    const next = nextTrackIndex(trackRef.current);
    const el = elementsRef.current[next];
    if (el) el.currentTime = 0;
    if (!muted && !suspended && el) {
      // Inside the tap, for iOS.
      outputRef.current?.needleDrop(volumeRef.current);
      void el.play().catch(() => {});
    }
    setTrack(next);
  }, [muted, suspended, cancelSegue]);

  const setPitch = useCallback((p: number) => {
    setPitchState(Math.max(1 - PITCH_RANGE, Math.min(1 + PITCH_RANGE, p)));
  }, []);
  const setVolume = useCallback((v: number) => setVolumeState(Math.max(0, Math.min(1, v))), []);

  return (
    <AmbienceContext.Provider value={{ muted, suspended, setSuspended, available, toggleMute, pitch, setPitch, volume, setVolume, track, nextTrack }}>
      {children}
    </AmbienceContext.Provider>
  );
};

/** The ambience context if there is one (a dock rendered alone has none). */
export const useAmbienceOptional = () => useContext(AmbienceContext);

export const useAmbience = () => {
  const ctx = useContext(AmbienceContext);
  if (!ctx) throw new Error("useAmbience must be used within AmbienceProvider");
  return ctx;
};
