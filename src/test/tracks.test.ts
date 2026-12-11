import { describe, it, expect } from "vitest";
import { TRACKS, nextTrackIndex } from "@/content/tracks";

describe("turntable records", () => {
  it("plays Dinner Party first and keeps Odetta second", () => {
    expect(TRACKS.map((t) => t.id)).toEqual(["dinner-party", "odetta"]);
  });
  it("returns to the first record after the last", () => {
    expect(nextTrackIndex(0)).toBe(1);
    expect(nextTrackIndex(1)).toBe(0);
  });
  it("uses no em-dash in record copy", () => {
    TRACKS.forEach((t) => expect(JSON.stringify(t)).not.toContain("\u2014"));
  });
});
