import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Dictation in Rose's dock, on a computer (docs/rose-dictation.md, steps 2b and 3).
 *
 * On-device only: the microphone appears only where the browser can recognise speech on the device
 * (`processLocally`, Chrome 139 and later). Rose never asks for recognition in the cloud, so the site never sends or
 * receives audio, and there is no paid fallback: where on-device recognition is unavailable, there is no button.
 * Phones keep their keyboard's microphone.
 *
 * The hook never sends anything: it hands the recognised text back to the field, and the visitor sends it.
 */

export type DictationLang = "fr-FR" | "en-US";
export type DictationStatus = "unsupported" | "ready" | "preparing" | "listening";

type Availability = "available" | "downloadable" | "downloading" | "unavailable";
type Options = { langs: string[]; processLocally: boolean };
type ResultList = ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  processLocally?: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { resultIndex: number; results: ResultList }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionCtor = (new () => Recognition) & {
  available?: (o: Options) => Promise<Availability>;
  install?: (o: Options) => Promise<boolean>;
};

export const recognitionCtor = (): RecognitionCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

export const defaultDictationLang = (): DictationLang =>
  typeof navigator !== "undefined" && /^fr\b/i.test(navigator.language || "") ? "fr-FR" : "en-US";

/** Plain lines shown under the field when dictation cannot go on. */
export const DICTATION_MESSAGES = {
  refused: "Microphone access was refused. You can still type your question.",
  failed: "Dictation stopped. You can type, or try the microphone again.",
  unavailable: "Dictation is not available in this browser. You can type your question.",
} as const;

type Live = { final: string; interim: string };

export function useDictation({ enabled, onDone }: { enabled: boolean; onDone: (text: string) => void }) {
  const [status, setStatus] = useState<DictationStatus>("unsupported");
  const [lang, setLang] = useState<DictationLang>(defaultDictationLang);
  const [live, setLive] = useState<Live>({ final: "", interim: "" });
  const [message, setMessage] = useState<string | null>(null);
  const needsInstall = useRef(false);
  const rec = useRef<Recognition | null>(null);
  const finalRef = useRef("");
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  // The button shows where the browser offers on-device recognition at all. Whether this language is available on this
  // device is asked on the first click, not on every opening of the dock: the check can download a model, and in one
  // headless Chromium build it crashed the tab, so a visitor who never dictates never runs it.
  useEffect(() => {
    const Ctor = recognitionCtor();
    setStatus(enabled && Ctor && typeof Ctor.available === "function" ? "ready" : "unsupported");
  }, [enabled]);
  const checked = useRef<Partial<Record<DictationLang, boolean>>>({});

  useEffect(() => () => rec.current?.abort(), []);

  const finish = useCallback(() => {
    rec.current = null;
    const text = finalRef.current.trim();
    finalRef.current = "";
    setLive({ final: "", interim: "" });
    setStatus((s) => (s === "unsupported" ? s : "ready"));
    if (text) onDoneRef.current(text);
  }, []);

  const start = useCallback(async () => {
    const Ctor = recognitionCtor();
    if (!Ctor || rec.current) return;
    setMessage(null);
    if (!checked.current[lang]) {
      setStatus("preparing");
      const a = await Ctor.available?.({ langs: [lang], processLocally: true }).catch(() => "unavailable" as const);
      if (!a || a === "unavailable") {
        setStatus("unsupported");
        setMessage(DICTATION_MESSAGES.unavailable);
        return;
      }
      needsInstall.current = a === "downloadable" || a === "downloading";
      checked.current[lang] = true;
    }
    if (needsInstall.current && typeof Ctor.install === "function") {
      setStatus("preparing");
      const ok = await Ctor.install({ langs: [lang], processLocally: true }).catch(() => false);
      if (!ok) {
        setStatus("unsupported");
        setMessage(DICTATION_MESSAGES.unavailable);
        return;
      }
      needsInstall.current = false;
    }
    const r = new Ctor();
    r.lang = lang;
    r.processLocally = true;
    r.continuous = true;
    r.interimResults = true;
    finalRef.current = "";
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalRef.current = `${finalRef.current} ${res[0].transcript}`.replace(/\s+/g, " ");
        else interim += res[0].transcript;
      }
      setLive({ final: finalRef.current.trim(), interim: interim.trim() });
    };
    r.onerror = (e) => {
      if (e.error === "aborted" || e.error === "no-speech") return;
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setMessage(DICTATION_MESSAGES.refused);
      else if (e.error === "language-not-supported") { setMessage(DICTATION_MESSAGES.unavailable); setStatus("unsupported"); }
      else setMessage(DICTATION_MESSAGES.failed);
    };
    r.onend = finish;
    rec.current = r;
    setLive({ final: "", interim: "" });
    setStatus("listening");
    try {
      r.start();
    } catch {
      rec.current = null;
      setStatus("ready");
      setMessage(DICTATION_MESSAGES.failed);
    }
  }, [lang, finish]);

  const stop = useCallback(() => { rec.current?.stop(); }, []);
  const toggle = useCallback(() => { if (rec.current) stop(); else void start(); }, [start, stop]);
  const switchLang = useCallback(() => {
    if (rec.current) return;
    setLang((l) => (l === "fr-FR" ? "en-US" : "fr-FR"));
  }, []);

  return { status, lang, live, message, toggle, stop, switchLang, clearMessage: () => setMessage(null) };
}
