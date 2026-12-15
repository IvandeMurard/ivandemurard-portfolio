import { describe, it, expect } from "vitest";
import { DUCK_GAIN, SEGUE, nextRecordDue, secondsLeft, segueStage } from "@/lib/radioSegue";
import { TRACKS } from "@/content/tracks";

describe("radio link between records", () => {
  it("brings the voice in 10 seconds before the record ends", () => {
    expect(segueStage(10.2)).not.toBe("voice");
    expect(segueStage(10)).toBe("voice");
    expect(segueStage(4)).toBe("voice");
  });
  it("dips the music 1 second before the voice", () => {
    expect(segueStage(11.2)).toBe("play");
    expect(segueStage(11)).toBe("duck");
    expect(segueStage(10.5)).toBe("duck");
  });
  it("dips the music by 12 dB", () => {
    expect(SEGUE.duckDb).toBe(-12);
    expect(20 * Math.log10(DUCK_GAIN)).toBeCloseTo(-12, 6);
  });
  it("starts the next record 3 seconds before the voice ends", () => {
    expect(nextRecordDue(3.2)).toBe(false);
    expect(nextRecordDue(3)).toBe(true);
    expect(nextRecordDue(NaN)).toBe(false);
  });
  it("leaves a record alone while its length is unknown", () => {
    expect(segueStage(NaN)).toBe("play");
  });
  it("counts the time left at the speed of the platter", () => {
    expect(secondsLeft({ duration: 100, currentTime: 80, playbackRate: 1 })).toBe(20);
    expect(secondsLeft({ duration: 100, currentTime: 80, playbackRate: 1.25 })).toBe(16);
  });
  it("gives the voice to Dinner Party only, as a link and not as a record", () => {
    expect(TRACKS.map((t) => Boolean(t.outro))).toEqual([true, false]);
    expect(TRACKS).toHaveLength(2);
  });
});
