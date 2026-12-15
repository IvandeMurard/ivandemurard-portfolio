/**
 * The radio link between two records: the host talks over the end of one side
 * and hands over to the next, like a late-night show. Times are in seconds of
 * real listening time (the pitch fader is already accounted for by the caller).
 */
export const SEGUE = {
  /** The voice comes in this long before the record ends. */
  voiceLead: 10,
  /** The music starts dipping this long before the voice. */
  duckLead: 1,
  /** How far the music dips under the voice. */
  duckDb: -12,
  /** How long the dip, and the rise back, take. */
  duckSeconds: 1,
  /** The next record starts this long before the voice ends, still dipped. */
  nextLead: 3,
} as const;

/** The dip as a gain factor: -12 dB is about a quarter of the level. */
export const DUCK_GAIN = 10 ** (SEGUE.duckDb / 20);

export type SegueStage = "play" | "duck" | "voice";

/** What the end of a record calls for, from the seconds it has left. */
export const segueStage = (remaining: number): SegueStage => {
  if (!Number.isFinite(remaining)) return "play";
  if (remaining <= SEGUE.voiceLead) return "voice";
  if (remaining <= SEGUE.voiceLead + SEGUE.duckLead) return "duck";
  return "play";
};

/** True once the voice is close enough to its end for the next record to start under it. */
export const nextRecordDue = (voiceRemaining: number) =>
  Number.isFinite(voiceRemaining) && voiceRemaining <= SEGUE.nextLead;

/** Seconds of real time left on a media element at its current speed. */
export const secondsLeft = (el: { duration: number; currentTime: number; playbackRate?: number }) =>
  (el.duration - el.currentTime) / (el.playbackRate || 1);
