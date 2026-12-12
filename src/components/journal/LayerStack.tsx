import { useEffect, useRef, useState } from "react";
import type { PyramidLayer } from "@/content/journal";
import { layerStepId } from "@/content/layerSteps";
import { cn } from "@/lib/utils";

/**
 * The reliability pyramid as a stack that builds as you read: the base first, then each layer that assumes the one
 * below it. On a large screen (1024 px wide, 720 px tall) with motion allowed, the figure and the list stay pinned
 * while the page scrolls, and each scroll step brings the next layer up. Anywhere else, the same stack and the same
 * list, with every layer open: nothing is shown only to people who scroll.
 *
 * The SVG is decoration (aria-hidden, no text in it). Every word is HTML, at 13 px or more.
 * Each layer is a section the Rose dock follows (data-rose-section): its id is a real anchor, so a link from Rose
 * to #pyramid-layer-3 lands on that layer. After the stack, data-rose-section-end hands the dock back to the h2.
 */

const QUERY = "(min-width: 1024px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)";

/** Read order is bottom up: the base, then layer 1 to layer 5. The note's data lists them top down. */
const bottomUp = (layers: PyramidLayer[]) => [...layers].reverse();

// Plate geometry, in the SVG's own units: a 2:1 isometric diamond, a thin edge, a fixed step between plates.
const A = 150; // half width
const B = 75; // half height
const EDGE = 9;
const STEP = 54;
const LIFT = 10; // the layer being read rises out of the stack
const ROOM = 26; // the layers not reached yet move up to clear it
const CX = 170;
const W = 340;

const plateY = (i: number, n: number) => ROOM + LIFT + B + (n - 1 - i) * STEP;
const viewHeight = (n: number) => plateY(0, n) + B + EDGE + 4;

/** A point on the plate, from local coordinates u, v in [-1, 1]. */
const iso = (cy: number, u: number, v: number) => `${CX + ((u - v) * A) / 2},${cy + ((u + v) * B) / 2}`;

type PlateState = "built" | "active" | "ahead";

const Plate = ({ cy, state, base }: { cy: number; state: PlateState; base?: boolean }) => {
  const top = [iso(cy, -1, -1), iso(cy, 1, -1), iso(cy, 1, 1), iso(cy, -1, 1)].join(" ");
  const left = `${CX - A},${cy} ${CX},${cy + B} ${CX},${cy + B + EDGE} ${CX - A},${cy + EDGE}`;
  const right = `${CX},${cy + B} ${CX + A},${cy} ${CX + A},${cy + EDGE} ${CX},${cy + B + EDGE}`;
  const ahead = state === "ahead";
  const active = state === "active";
  const stroke = active ? "stroke-secondary" : ahead ? "stroke-outline-variant" : "stroke-heading";
  // No dashes: on this site a dashed line means Synthetic PoC (the Aetherix figure). A layer not reached yet in the
  // reading is only paler.
  const dash = undefined;
  const width = active ? 1.6 : base ? 1.3 : 1;
  const lines = [-0.45, 0, 0.45];
  return (
    <g>
      <polygon points={left} className={cn(stroke, ahead ? "fill-none" : "fill-surface-container-low")} strokeWidth={width} strokeDasharray={dash} strokeOpacity={ahead ? 0.35 : active ? 1 : 0.45} />
      <polygon points={right} className={cn(stroke, ahead ? "fill-none" : "fill-surface-container")} strokeWidth={width} strokeDasharray={dash} strokeOpacity={ahead ? 0.35 : active ? 1 : 0.45} />
      <polygon
        points={top}
        className={cn(stroke, ahead ? "fill-none" : active ? "fill-secondary" : "fill-surface-container-lowest")}
        style={active ? { fillOpacity: 0.12 } : undefined}
        strokeWidth={width}
        strokeDasharray={dash}
        strokeOpacity={ahead ? 0.35 : active ? 1 : 0.45}
      />
      {!ahead &&
        lines.map((v) => (
          <polyline
            key={v}
            points={`${iso(cy, -0.55, v)} ${iso(cy, 0.4, v)}`}
            className={active ? "stroke-secondary" : "stroke-heading"}
            strokeOpacity={active ? 0.8 : 0.25}
            strokeWidth={1}
            fill="none"
          />
        ))}
    </g>
  );
};

/** The drawing and the level names beside it. `active` is null in the static version: every plate is built. */
const StackFigure = ({ layers, active }: { layers: PyramidLayer[]; active: number | null }) => {
  const n = layers.length;
  const h = viewHeight(n);
  const offset = (i: number) => (active === null ? 0 : i === active ? -LIFT : i > active ? -ROOM : 0);
  const stateOf = (i: number): PlateState => (active === null || i < active ? "built" : i === active ? "active" : "ahead");
  return (
    <div className="relative mx-auto w-full max-w-[28rem]" style={{ aspectRatio: `${W + 120} / ${h}` }}>
      <svg viewBox={`0 0 ${W} ${h}`} aria-hidden="true" className="absolute right-0 top-0 h-full" style={{ width: `${(W / (W + 120)) * 100}%` }}>
        {/* Drawn from the base up, so each plate covers the one below it. */}
        {layers.map((layer, i) => (
          <g key={layer.level} style={{ transform: `translateY(${offset(i)}px)`, transition: "transform 500ms cubic-bezier(0.4, 0, 0.2, 1)" }}>
            <Plate cy={plateY(i, n)} state={stateOf(i)} base={layer.base} />
          </g>
        ))}
      </svg>
      <ol aria-hidden="true" className="m-0 list-none p-0">
        {layers.map((layer, i) => (
          <li
            key={layer.level}
            className={cn(
              "absolute left-0 font-label text-[13px] uppercase leading-none tracking-[0.16em] transition-[color,transform] duration-500",
              stateOf(i) === "active" ? "text-secondary" : stateOf(i) === "ahead" ? "text-on-surface-variant/60" : "text-on-surface-variant",
            )}
            style={{ top: `${((plateY(i, n) + offset(i)) / h) * 100}%`, transform: "translateY(-50%)" }}
          >
            {layer.level}
          </li>
        ))}
      </ol>
    </div>
  );
};

const Facts = ({ layer }: { layer: PyramidLayer }) => (
  <>
    {layer.detail && <p className="mt-2 font-body text-[15px] font-normal leading-relaxed text-on-surface-variant">{layer.detail}</p>}
    <dl className="mt-3 grid gap-3 sm:grid-cols-2">
      {layer.product && (
        <div>
          <dt className="font-label text-[13px] uppercase tracking-[0.16em] text-secondary">Where it runs</dt>
          <dd className="mt-1 font-body text-[14px] font-normal text-on-surface-variant">{layer.product}</dd>
        </div>
      )}
      {layer.signal && (
        <div>
          <dt className="font-label text-[13px] uppercase tracking-[0.16em] text-secondary">Signal emitted</dt>
          <dd className="mt-1 font-body text-[14px] font-normal text-on-surface-variant">{layer.signal}</dd>
        </div>
      )}
    </dl>
  </>
);

const Title = ({ layer }: { layer: PyramidLayer }) => (
  <>
    <span className="block font-label text-[13px] uppercase tracking-[0.16em] text-secondary">
      {layer.level}
      {layer.base && <span className="sr-only"> (foundation)</span>}
    </span>
    <span className="mt-1 block font-headline text-xl text-heading">{layer.name}</span>
    {layer.note && <span className="mt-1 block font-body text-[14px] font-normal text-on-surface-variant">{layer.note}</span>}
  </>
);

/** Every layer open, in reading order. Each item is the section the dock follows. */
const StaticStack = ({ layers }: { layers: PyramidLayer[] }) => (
  <div className="grid gap-10 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] md:items-start">
    <StackFigure layers={layers} active={null} />
    <ol aria-label="Layered model, from the foundation up" className="m-0 list-none space-y-6 p-0">
      {layers.map((layer) => (
        <li key={layer.level} id={layerStepId(layer.level)} data-rose-section={layerStepId(layer.level)} data-rose-heading={layer.name} className="scroll-mt-28 border-t border-outline-variant pt-4">
          <Title layer={layer} />
          <Facts layer={layer} />
        </li>
      ))}
    </ol>
  </div>
);

const SEGMENT_VH = 46;

/** Pinned figure and list; one scroll step per layer. */
const PinnedStack = ({ layers }: { layers: PyramidLayer[] }) => {
  const [active, setActive] = useState(0);
  const markers = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    // The same rule as the dock: the last marker above the upper third of the viewport.
    const pick = () => {
      const line = window.innerHeight / 3;
      let next = 0;
      markers.current.forEach((m, i) => {
        if (m && m.getBoundingClientRect().top <= line) next = i;
      });
      setActive(next);
    };
    pick();
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    return () => {
      window.removeEventListener("scroll", pick);
      window.removeEventListener("resize", pick);
    };
  }, []);

  const go = (i: number) => markers.current[i]?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="relative" style={{ height: `calc(${(layers.length - 0.5) * SEGMENT_VH}vh + 100svh - 6rem)` }}>
      {layers.map((layer, i) => (
        <div
          key={layer.level}
          ref={(el) => (markers.current[i] = el)}
          id={layerStepId(layer.level)}
          data-rose-section={layerStepId(layer.level)}
          data-rose-heading={layer.name}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 h-px w-px scroll-mt-24"
          style={{ top: `${i * SEGMENT_VH}vh` }}
        />
      ))}
      <div
        className="sticky top-24 grid h-[calc(100svh-6rem)] grid-cols-[minmax(0,27rem)_minmax(0,1fr)] items-center gap-10"
        style={{ paddingBottom: "var(--rose-dock-reserve, 0px)" }}
      >
        <StackFigure layers={layers} active={active} />
        <ol aria-label="Layered model, from the foundation up" className="m-0 list-none space-y-2 p-0">
          {layers.map((layer, i) => {
            const open = i === active;
            return (
              <li key={layer.level}>
                <div
                  className={cn(
                    "rounded-sm border transition-[background-color,border-color] duration-500",
                    open ? "border-secondary/60 bg-surface-container-lowest px-5 py-4" : "border-outline-variant bg-surface-container-low/60",
                  )}
                >
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`${layerStepId(layer.level)}-facts`}
                    onClick={() => go(i)}
                    className={cn("block w-full text-left", open ? "" : "px-5 py-2.5 hover:bg-surface-container")}
                  >
                    {open ? (
                      <Title layer={layer} />
                    ) : (
                      <span className="flex items-baseline gap-3">
                        <span className="w-[4.5rem] shrink-0 font-label text-[13px] uppercase tracking-[0.16em] text-on-surface-variant">{layer.level}</span>
                        <span className="font-headline text-[17px] text-on-surface-variant">{layer.name}</span>
                      </span>
                    )}
                  </button>
                  <div id={`${layerStepId(layer.level)}-facts`} hidden={!open}>
                    <Facts layer={layer} />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
};

export const LayerStack = ({ layers }: { layers: PyramidLayer[] }) => {
  // Static first, as in the pre-rendered page; pinned only once the screen is known to suit it.
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia?.(QUERY);
    if (!mq) return;
    const update = () => setPinned(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);
  const ordered = bottomUp(layers);
  return (
    <div data-layer-stack className="not-italic">
      {pinned ? <PinnedStack layers={ordered} /> : <StaticStack layers={ordered} />}
      <div data-rose-section-end aria-hidden="true" />
    </div>
  );
};

export default LayerStack;
