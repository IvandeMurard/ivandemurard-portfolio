import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAmbience, PITCH_RANGE } from "./AmbienceProvider";
import { useHaptic } from "@/hooks/useHaptic";
import { VinylDeck, VinylRecord } from "./VinylDeck";
import { SteelFader } from "./SteelFader";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { TRACKS } from "@/content/tracks";

/**
 * AmbienceControl: a mini record in the header.
 * Click the record to start/stop; the chevron opens an analog deck
 * (platter, tonearm, pitch fader with quartz lock, volume).
 */
export const AmbienceControl = ({ size = "md" }: { size?: "sm" | "md" }) => {
  const { muted, suspended, available, toggleMute, pitch, setPitch, volume, setVolume, track, nextTrack } = useAmbience();
  const record = TRACKS[track] ?? TRACKS[0];
  const haptic = useHaptic();
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const wasZero = useRef(true);

  const pct = Math.round((pitch - 1) * 1000) / 10;
  useEffect(() => {
    const zero = Math.abs(pct) < 0.05;
    if (zero && !wasZero.current) haptic("select");
    wasZero.current = zero;
  }, [pct, haptic]);

  if (!available) return null;
  // Rose speaking holds the record: it stops turning, and says why. It comes back by itself when she is done.
  const playing = !muted && !suspended;
  const heldCaption = suspended && !muted ? "record paused · Rose is speaking" : null;
  // The plain paper-label record: 40 px on a desktop, 36 px on a phone, in a hit area of 44 x 44 px.
  const disc = size === "sm" ? 36 : 40;

  const panel = isMobile ? null : (
        <>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <div>
              <p className="font-mono text-kicker uppercase tracking-[0.14em] text-on-surface">{record.title}</p>
              <p className="font-mono text-meta text-on-surface-variant" data-ambience-caption>{heldCaption ?? record.caption}</p>
            </div>
            <button
              type="button"
              onClick={() => { haptic("tap"); nextTrack(); }}
              aria-label="Change the record"
              className="shrink-0 rounded-sm border border-outline-variant px-1.5 py-0.5 font-mono text-kicker uppercase tracking-[0.1em] text-on-surface-variant hover:border-secondary hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/60"
            >
              Flip
            </button>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Lift the needle" : "Drop the needle"}
              className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/60"
            >
              <VinylDeck playing={playing} pitch={pitch} cover={record.cover} />
            </button>

            {/* Pitch fader, vertical, + at top like a Technics */}
            <div className="flex flex-1 flex-col items-center justify-between py-1">
              <span className="font-mono text-kicker uppercase tracking-[0.14em] text-on-surface-variant">Pitch</span>
              <SteelFader
                label="Pitch"
                orientation="vertical"
                length={108}
                min={-PITCH_RANGE * 100}
                max={PITCH_RANGE * 100}
                step={0.1}
                value={-pct}
                valueText={`${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`}
                onChange={(v) => setPitch(1 - v / 100)}
                detentEvery={2}
                snap={{ at: 0, radius: 0.4 }}
                ticks={[{ at: -8, label: "+8" }, { at: -4, label: "+4" }, { at: 0, label: "0" }, { at: 4, label: "-4" }, { at: 8, label: "-8" }]}
              />
              <span className="font-mono text-meta tabular-nums text-on-surface">
                {pct > 0 ? "+" : ""}
                {pct.toFixed(1)}%
              </span>
              <button
                type="button"
                onClick={() => {
                  haptic("select");
                  setPitch(1);
                }}
                className="mt-1 inline-flex items-center gap-1 rounded-sm border border-outline-variant px-1.5 py-0.5 font-mono text-kicker uppercase tracking-[0.1em] text-on-surface-variant hover:border-secondary hover:text-secondary"
                title="Quartz lock: back to 0%"
              >
                <span className={["h-[5px] w-[5px] rounded-full", Math.abs(pct) < 0.05 ? "bg-secondary" : "bg-outline-variant"].join(" ")} />
                Quartz
              </button>
            </div>
          </div>

          <label className="mt-4 flex items-center gap-3">
            <span className="font-mono text-kicker uppercase tracking-[0.14em] text-on-surface-variant w-12">Volume</span>
            <span className="flex-1"><SteelFader
              label="Volume"
              length={170}
              min={0}
              max={100}
              step={1}
              value={Math.round(volume * 100)}
              onChange={(v) => setVolume(v / 100)}
              detentEvery={10}
            /></span>
            <span className="font-mono text-meta tabular-nums text-on-surface w-8 text-right">{Math.round(volume * 100)}</span>
          </label>

          {record.liner && <p className="mt-3 font-serif text-meta text-on-surface-variant" data-liner-note>{record.liner}</p>}
          <p className="mt-3 font-mono text-kicker uppercase tracking-[0.14em] text-on-surface-variant">
            33⅓ rpm · analog pitch, speed and key move together
          </p>
        </>
  );

  function toggle() {
    haptic("toggle");
    toggleMute();
  };

  return (
    <div className="inline-flex h-11 items-center gap-0.5">
      <button
        type="button"
        role="switch"
        aria-checked={playing}
        aria-label={heldCaption ?? (playing ? "Stop the record" : "Play the record")}
        title={heldCaption ?? (playing ? "Stop the record" : "Play the record")}
        onClick={toggle}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/60"
      >
        <span className={["transition-opacity duration-300", playing ? "opacity-100" : "opacity-70"].join(" ")}>
          <VinylRecord size={disc} playing={playing} pitch={pitch} />
        </span>
      </button>
      {isMobile ? (
        <Drawer open={open} onOpenChange={setOpen} shouldScaleBackground={false}>
          <DrawerTrigger asChild>
          <button
            type="button"
            aria-label="Open turntable controls"
            title="Turntable"
            onClick={() => haptic("tap")}
            className="inline-flex h-8 items-center justify-center px-0.5 rounded text-on-surface-variant hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/60"
          >
            <ChevronDown size={12} strokeWidth={1.5} className={["transition-transform duration-300", open ? "rotate-180" : ""].join(" ")} />
          </button>
          </DrawerTrigger>
          <DrawerContent className="border-outline-variant bg-surface-container px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">
          <DrawerTitle className="sr-only">Turntable controls</DrawerTitle>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <div>
              <p className="font-mono text-kicker uppercase tracking-[0.14em] text-on-surface">{record.title}</p>
              <p className="font-mono text-meta text-on-surface-variant" data-ambience-caption>{heldCaption ?? record.caption}</p>
            </div>
            <button
              type="button"
              onClick={() => { haptic("tap"); nextTrack(); }}
              aria-label="Change the record"
              className="shrink-0 rounded-sm border border-outline-variant px-1.5 py-0.5 font-mono text-kicker uppercase tracking-[0.1em] text-on-surface-variant hover:border-secondary hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/60"
            >
              Flip
            </button>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Lift the needle" : "Drop the needle"}
              className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/60"
            >
              <VinylRecord size={88} playing={playing} pitch={pitch} sleeve cover={record.cover} />
            </button>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="grid min-w-0 grid-cols-[1fr_auto] items-center gap-x-3">
                <span className="w-12 font-mono text-kicker uppercase tracking-[0.14em] text-on-surface-variant">Pitch</span>
                <span className="col-span-2 row-start-2 min-w-0">
                  <SteelFader
                    label="Pitch"
                    length={220}
                    min={-PITCH_RANGE * 100}
                    max={PITCH_RANGE * 100}
                    step={0.1}
                    value={pct}
                    valueText={`${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`}
                    onChange={(v) => setPitch(1 + v / 100)}
                    detentEvery={2}
                    snap={{ at: 0, radius: 0.4 }}
                  />
                </span>
                <button
                  type="button"
                  onClick={() => {
                    haptic("select");
                    setPitch(1);
                  }}
                  className="inline-flex h-8 min-w-[3.25rem] items-center justify-center gap-1 rounded-sm border border-outline-variant px-1.5 font-mono text-meta tabular-nums text-on-surface"
                  aria-label="Quartz lock: back to 0%"
                >
                  <span className={["h-[5px] w-[5px] rounded-full", Math.abs(pct) < 0.05 ? "bg-secondary" : "bg-outline-variant"].join(" ")} />
                  {pct > 0 ? "+" : ""}
                  {pct.toFixed(1)}
                </button>
              </div>
              <div className="grid min-w-0 grid-cols-[1fr_auto] items-center gap-x-3">
                <span className="w-12 font-mono text-kicker uppercase tracking-[0.14em] text-on-surface-variant">Volume</span>
                <span className="col-span-2 row-start-2 min-w-0">
                  <SteelFader
                    label="Volume"
                    length={220}
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(volume * 100)}
                    onChange={(v) => setVolume(v / 100)}
                    detentEvery={10}
                  />
                </span>
                <span className="w-[3.25rem] text-right font-mono text-meta tabular-nums text-on-surface">{Math.round(volume * 100)}</span>
              </div>
            </div>
          </div>
          {record.liner && <p className="mt-3 font-serif text-meta text-on-surface-variant" data-liner-note>{record.liner}</p>}
          </DrawerContent>
        </Drawer>
      ) : (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Open turntable controls"
            title="Turntable"
            onClick={() => haptic("tap")}
            className="inline-flex h-8 items-center justify-center px-0.5 rounded text-on-surface-variant hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary/60"
          >
            <ChevronDown size={12} strokeWidth={1.5} className={["transition-transform duration-300", open ? "rotate-180" : ""].join(" ")} />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" sideOffset={10} className="w-[300px] p-4 bg-surface-container border-outline-variant">
          {panel}
        </PopoverContent>
      </Popover>
      )}
    </div>
  );
};

export default AmbienceControl;
