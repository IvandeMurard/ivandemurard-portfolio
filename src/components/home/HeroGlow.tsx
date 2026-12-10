import { useEffect, useState, type CSSProperties } from "react";
import { useMood } from "@/components/MoodProvider";
import { heroAmbience, heroLight, sunTimes, useParisNow, type HeroLight } from "@/lib/parisClock";

const LIGHTS: HeroLight[] = ["morning", "midday", "late", "dusk"];

// The glow warms in once per page load. A later visit to the homepage in the same load (a route change) does not replay it.
let arrived = false;
/** Test helper: a new page load. */
export const resetHeroArrival = () => { arrived = false; };

/**
 * A diffuse light moving with Paris time and seasonal solar height, with distinct dawn and sunset palettes.
 * Layers stay mounted for continuous blending. At night, or in Dusk mood, an indoor glow takes over.
 * Only geometry and blend levels come from the clock; all colours remain CSS tokens.
 */
export const HeroGlow = () => {
  const { mood, preview } = useMood();
  const { date, minutes } = useParisNow();
  const m = preview ?? mood;
  const sun = sunTimes(date);
  const active = heroLight(minutes, m, sun);
  const light = heroAmbience(minutes, m, sun);
  const style = {
    "--sun-x": `${light.x}%`, "--sun-y": `${light.y}%`,
    "--light-morning": light.morning, "--light-midday": light.midday,
    "--light-late": light.late, "--light-lamp": light.lamp,
    "--light-twilight": light.twilight,
    "--twilight-early": `${light.early * 100}%`,
    "--twilight-middle": `${light.middle * 100}%`,
    "--twilight-gold": `${light.gold * 100}%`,
  } as CSSProperties;
  const [arrive] = useState(() => !arrived);
  useEffect(() => { arrived = true; }, []);
  return (
    <div aria-hidden="true" className="hero-glow" style={style} data-hero-glow={active} data-sun-phase={light.phase} data-twilight={light.palette} {...(arrive ? { "data-arrive": "" } : {})}>
      <div className="hero-breath">
      {LIGHTS.map((l) => (
        <div key={l} className="hero-glow-layer" data-light={l} {...(l === active ? { "data-active": "" } : {})} />
      ))}
      <div className="hero-glow-layer hero-twilight" />
      </div>
      <div className="hero-grain" />
    </div>
  );
};

export default HeroGlow;
