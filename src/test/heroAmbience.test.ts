import { describe, expect, it } from "vitest";
import { heroAmbience, sunTimes } from "@/lib/parisClock";

const sun = { sunrise: 480, sunset: 1020, dawn: 445, dusk: 1055, noonAltitude: 40 };

describe("Approved homepage solar lighting", () => {
  it("travels left to right, with the highest position at noon", () => {
    const morning = heroAmbience(480, "day", sun);
    const noon = heroAmbience(750, "day", sun);
    const evening = heroAmbience(1019, "day", sun);
    expect(morning.x).toBe(8);
    expect(noon.x).toBe(50);
    expect(evening.x).toBeGreaterThan(91);
    expect(noon.y).toBeLessThan(morning.y);
    expect(noon.y).toBeLessThan(evening.y);
  });

  it("keeps winter sunlight lower and dimmer than summer sunlight", () => {
    const noon = (date: string) => {
      const s = sunTimes(date);
      return heroAmbience((s.sunrise + s.sunset) / 2, "day", s);
    };
    const winter = noon("2026-12-21"), summer = noon("2026-06-21");
    expect(winter.y).toBeGreaterThan(summer.y);
    expect(winter.midday).toBeLessThan(summer.midday);
  });

  it("advances dawn toward gold and reverses sunset toward night", () => {
    const early = heroAmbience(450, "day", sun), dawn = heroAmbience(475, "day", sun);
    const sunset = heroAmbience(1025, "day", sun), late = heroAmbience(1050, "day", sun);
    expect(early.palette).toBe("dawn");
    expect(sunset.palette).toBe("sunset");
    expect(dawn.gold).toBeGreaterThan(early.gold);
    expect(sunset.gold).toBeGreaterThan(late.gold);
    expect(dawn.twilight).toBeGreaterThan(early.twilight);
    expect(sunset.twilight).toBeGreaterThan(late.twilight);
  });

  it("hands over to the indoor lamp at night", () => {
    const night = heroAmbience(1200, "day", sun);
    expect(night.lamp).toBe(1);
    expect(night.morning + night.midday + night.late + night.twilight).toBe(0);
    expect(heroAmbience(1050, "day", sun).lamp).toBeLessThan(night.lamp);
  });

  it("preserves Dusk's indoor light at every hour", () => {
    for (const minutes of [0, 450, 480, 750, 1020, 1050, 1439]) {
      const light = heroAmbience(minutes, "dusk", sun);
      expect(light.lamp).toBe(1);
      expect(light.morning + light.midday + light.late + light.twilight).toBe(0);
    }
  });

  it("has no sudden light-level or position jumps at solar boundaries", () => {
    for (const minutes of [445, 480, 525, 960, 1020, 1055]) {
      const before = heroAmbience(minutes - 0.001, "day", sun);
      const after = heroAmbience(minutes + 0.001, "day", sun);
      for (const key of ["morning", "midday", "late", "lamp", "twilight", "x", "y"] as const) {
        expect(Math.abs(before[key] - after[key]), `${minutes}: ${key}`).toBeLessThan(0.01);
      }
    }
  });
});