import dinnerParty from "@/assets/dinner-party-if-it-aint-broke.mp3.asset.json";
import whatchu from "@/assets/whatchu-bringing-sleeve.png.asset.json";
import radioVoice from "@/assets/radio-voice-dinner-party.mp3.asset.json";
import odetta from "@/assets/dusk.mp3.asset.json";
import lowEnd from "@/assets/atcq-low-end-theory.png.asset.json";

/** The records on the turntable, in play order. The deck plays them in turn and returns to the first. */
/** `outro` is the radio voice that talks over the end of the record and hands over to the next one; it is a link, never a record of its own. */
export type Track = { id: string; title: string; cover: string; src: string; outro?: string };

export const TRACKS: Track[] = [
  {
    id: "dinner-party",
    title: "Dinner Party · If It Ain't Broke",
    cover: whatchu.url,
    src: dinnerParty.url,
    outro: radioVoice.url,
  },
  {
    id: "odetta",
    title: "Odetta · ATCQ Tribute",
    cover: lowEnd.url,
    src: odetta.url,
  },
];

export const nextTrackIndex = (i: number) => (i + 1) % TRACKS.length;
