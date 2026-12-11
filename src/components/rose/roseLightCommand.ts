import type { Mood } from "@/components/MoodProvider";

/**
 * Site controls handled in the dock, before any model call: the lights (Day, Dusk) and the header record (play, pause,
 * next record, volume). Only standalone, explicit commands, never questions about the work: "Comment allumer la lumière
 * dans Aetherix ?" or "Could Rose dim the lights?" go to Rose as questions. The local turn stays out of model history.
 */
export type Lang = "fr" | "en";
export type MusicAction = { kind: "play" } | { kind: "pause" } | { kind: "next" } | { kind: "louder" } | { kind: "quieter" } | { kind: "volume"; percent: number };
export type SiteCommand = { kind: "mood"; mood: Mood; lang: Lang } | { kind: "music"; action: MusicAction; lang: Lang };

const normalize = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/[’'-]/g, " ").replace(/[.,!?]/g, "").replace(/\s+/g, " ").trim()
  .replace(/^(?:rose[, ]+|est ce que (?:tu peux|vous pouvez) |peux tu |pourrais tu |tu peux |tu pourrais |pouvez vous |pourriez vous |vous pouvez |je voudrais (?:que tu )?|j aimerais (?:que tu )?|can you |could you |would you |will you |please )+/g, "")
  .replace(/(?: s il te plait| s il vous plait| svp| please)$/, "").trim();

// Lights, French then English. A mode needs a verb ("active le mode jour", "switch to dark mode") or the word "mode"
// ("mode nuit"): a bare "Day" or "Light" stays a question for Rose.
const FR_MODE_VERB = "(?:mets|mettez|mettre|remets|remettez|remettre|passe|passez|passer|active|activez|activer|bascule|basculez|basculer|choisis|choisissez|choisir|utilise|utilisez|utiliser|enclenche|enclenchez|enclencher|lance|lancez|lancer)";
const FR_MODE_LEAD = `(?:${FR_MODE_VERB}(?: (?:en|au|sur|a))?(?: (?:le|la|l))? (?:(?:mode|ambiance|theme) )?|(?:le )?(?:mode|ambiance|theme) )`;
const FR_LIGHTS = "(?:la lumiere|les lumieres|la lampe)";
const FR_DAY = new RegExp(`^(?:(?:allume|allumez|allumer|rallume|rallumez|rallumer) ${FR_LIGHTS}|${FR_MODE_LEAD}(?:jour|clair|lumineux|day|light))$`);
const FR_DUSK = new RegExp(`^(?:(?:eteins|eteignez|eteindre|tamise|tamisez|tamiser|baisse|baissez|baisser) ${FR_LIGHTS}|${FR_MODE_LEAD}(?:dusk|crepuscule|nuit|sombre|soir|tamise))$`);
const EN_MODE_LEAD = "(?:(?:set|switch|go|change|turn|enable|activate|use|put)(?: it| the site)?(?: (?:to|into|on|in))?(?: the)? |(?:the )?)";
const EN_DAY = new RegExp(`^(?:turn (?:on|up) (?:the )?lights?|turn (?:the )?lights? (?:on|up)|${EN_MODE_LEAD}(?:day|light|bright)(?: (?:mode|theme))|(?:set|switch|go|change) (?:to )?(?:the )?(?:day|light))$`);
const EN_DUSK = new RegExp(`^(?:turn off (?:the )?lights?|turn (?:the )?lights? off|dim (?:the )?lights?|${EN_MODE_LEAD}(?:dusk|dark|night)(?: (?:mode|theme))|(?:set|switch|go|change) (?:to )?(?:the )?(?:dusk|dark|night))$`);

// The record, French then English. "Record" here is always the header's music record.
const FR_THING = "(?:la musique|le disque|le vinyle|de la musique|un disque|la platine)";
const FR_PLAY = new RegExp(`^(?:(?:mets|mettre|lance(?:r)?|joue(?:r)?|demarre(?:r)?|remets|remettre|relance(?:r)?)(?: moi)? ${FR_THING})$`);
const FR_PAUSE = new RegExp(`^(?:(?:arrete(?:r)?|coupe(?:r)?|stoppe(?:r)?|stop|pause|eteins|eteindre)(?: moi)? ${FR_THING}|mets ${FR_THING} en pause)$`);
const FR_NEXT = /^(?:(?:disque|morceau|titre) suivant|(?:change|changer|passe|passer) (?:de |le )?(?:disque|morceau|titre)|(?:mets|passe)(?: moi)? (?:un autre|le) (?:disque|morceau)(?: suivant)?)$/;
const FR_UP = /^(?:(?:monte(?:r)?|augmente(?:r)?)(?: le)? (?:son|volume)(?: de la musique)?|plus fort)$/;
const FR_DOWN = /^(?:(?:baisse(?:r)?|diminue(?:r)?)(?: le)? (?:son|volume)(?: de la musique)?|moins fort)$/;
const FR_SET = /^(?:(?:mets|regle|monte|baisse)(?: le)? )?(?:son|volume)(?: a)? (\d{1,3}) ?(?:%|pour ?cent)?$/;

const EN_PLAY = /^(?:(?:play|start|resume)(?: some| the)? (?:music|record|vinyl)|put on (?:a |the |some )?(?:record|music|vinyl)|(?:the )?(?:music|record) on|drop the needle)$/;
const EN_PAUSE = /^(?:(?:stop|pause|mute)(?: the)? (?:music|record|vinyl)|turn off (?:the )?(?:music|record)|turn (?:the )?(?:music|record) off|(?:the )?(?:music|record) off|lift the needle)$/;
const EN_NEXT = /^(?:next (?:record|track|song)|(?:change|switch) (?:the )?(?:record|track|song)|(?:play|put on) (?:another|the next) (?:record|track|song))$/;
const EN_UP = /^(?:turn (?:the )?(?:music|volume|record|it) up|turn up (?:the )?(?:music|volume|record)|volume up|louder|increase (?:the )?volume)$/;
const EN_DOWN = /^(?:turn (?:the )?(?:music|volume|record|it) down|turn down (?:the )?(?:music|volume|record)|volume down|quieter|softer|lower (?:the )?volume|decrease (?:the )?volume)$/;
const EN_SET = /^(?:(?:set|turn) (?:the )?)?volume(?: to| at)? (\d{1,3}) ?(?:%|percent)?$/;

export const roseSiteCommand = (text: string): SiteCommand | null => {
  const n = normalize(text);
  if (!n) return null;
  if (FR_DAY.test(n)) return { kind: "mood", mood: "day", lang: "fr" };
  if (FR_DUSK.test(n)) return { kind: "mood", mood: "dusk", lang: "fr" };
  if (EN_DAY.test(n)) return { kind: "mood", mood: "day", lang: "en" };
  if (EN_DUSK.test(n)) return { kind: "mood", mood: "dusk", lang: "en" };
  const fr = FR_SET.exec(n);
  const set = fr ?? EN_SET.exec(n);
  if (set) {
    const percent = Number(set[1]);
    return percent <= 100 ? { kind: "music", action: { kind: "volume", percent }, lang: fr ? "fr" : "en" } : null;
  }
  const music: [RegExp, MusicAction, Lang][] = [
    [FR_PLAY, { kind: "play" }, "fr"], [FR_PAUSE, { kind: "pause" }, "fr"], [FR_NEXT, { kind: "next" }, "fr"],
    [FR_UP, { kind: "louder" }, "fr"], [FR_DOWN, { kind: "quieter" }, "fr"],
    [EN_PLAY, { kind: "play" }, "en"], [EN_PAUSE, { kind: "pause" }, "en"], [EN_NEXT, { kind: "next" }, "en"],
    [EN_UP, { kind: "louder" }, "en"], [EN_DOWN, { kind: "quieter" }, "en"],
  ];
  for (const [re, action, lang] of music) if (re.test(n)) return { kind: "music", action, lang };
  return null;
};

const MOOD_ANSWER: Record<Lang, Record<Mood, string>> = {
  fr: { day: "La lumière est allumée.", dusk: "La lumière est tamisée." },
  en: { day: "The lights are on.", dusk: "The lights are dimmed." },
};
export const moodAnswer = (mood: Mood, lang: Lang) => MOOD_ANSWER[lang][mood];

/** The lights only (kept for its callers and tests): same rules as roseSiteCommand. */
export const roseLightCommand = (text: string): { mood: Mood; answer: string } | null => {
  const c = roseSiteCommand(text);
  return c?.kind === "mood" ? { mood: c.mood, answer: moodAnswer(c.mood, c.lang) } : null;
};

/** What the record can do, as the dock sees it (the header record's own state). */
export type RecordControl = {
  available: boolean;
  muted: boolean;
  volume: number;
  toggleMute: () => void;
  setVolume: (v: number) => void;
  nextTrack: () => void;
  /** Title of the record that comes next, for the answer. */
  nextTitle: string;
};

const STEP = 0.15;

/**
 * Runs a music command on the record and returns the line Rose says. Called inside the visitor's keypress or click,
 * so starting the record counts as a user gesture (iOS and autoplay rules).
 */
export const runMusicCommand = (action: MusicAction, lang: Lang, r: RecordControl | null): string => {
  const fr = lang === "fr";
  if (!r || !r.available) return fr ? "Le disque n'est pas disponible pour le moment." : "The record is not available right now.";
  switch (action.kind) {
    case "play":
      if (!r.muted) return fr ? "Le disque tourne déjà." : "The record is already playing.";
      r.toggleMute();
      return fr ? "Le disque est lancé." : "The record is on.";
    case "pause":
      if (r.muted) return fr ? "Le disque est déjà arrêté." : "The record is already off.";
      r.toggleMute();
      return fr ? "Le disque est arrêté." : "The record is off.";
    case "next":
      r.nextTrack();
      return fr ? `Disque suivant : ${r.nextTitle}.` : `Next record: ${r.nextTitle}.`;
    default: {
      const target = action.kind === "volume" ? action.percent / 100 : r.volume + (action.kind === "louder" ? STEP : -STEP);
      const next = Math.round(Math.max(0, Math.min(1, target)) * 100) / 100;
      r.setVolume(next);
      const n = Math.round(next * 100);
      const line = fr ? `Volume à ${n} %.` : `Volume at ${n}%.`;
      // A volume set while the record is off waits for it: say so rather than imply sound.
      return r.muted ? `${line} ${fr ? "Le disque est arrêté." : "The record is off."}` : line;
    }
  }
};
