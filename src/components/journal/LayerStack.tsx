import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PyramidLayer } from "@/content/journal";
import { layerStepId } from "@/content/layerSteps";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

/**
 * The reliability pyramid as a stack of plates, read from the top of the page down: layer 5 first, the base last,
 * as the note lists them. On a large screen (1024 px wide, 760 px tall) with motion allowed, the figure and the list
 * stay pinned while the page scrolls; each scroll step lights the next plate in its own colour, the plates already
 * read lift away and fade, the plates still ahead wait in grey. Anywhere else, the same stack in colour and the same
 * list with every layer open: nothing is shown only to people who scroll.
 *
 * The SVG is decoration (aria-hidden, no text in it). Every word is HTML, at 13 px or more. Colours come from
 * --stack-0 … --stack-5 (index.css), kept away from the signal colours: a layer's colour says nothing about its status.
 * Each layer is a section the Rose dock follows (data-rose-section): its id is a real anchor, so a link from Rose
 * to #pyramid-layer-3 lands on that layer. After the stack, data-rose-section-end hands the dock back to the h2.
 */

const QUERY = "(min-width: 1024px) and (min-height: 760px) and (prefers-reduced-motion: no-preference)";

// Plate geometry, in the SVG's own units: a 2:1 isometric plate with rounded corners, a slab edge, a fixed step.
const A = 150; // half width
const B = 75; // half height
const EDGE = 12;
const STEP = 58;
const LIFT = 8; // the layer being read rises a little
const ROOM = 54; // the layers already read lift away to clear it
const CX = 170;
const W = 340;
const TOP = ROOM + LIFT + B + 6;

const plateY = (k: number) => TOP + k * STEP;
const viewHeight = (n: number) => plateY(n - 1) + B + EDGE + 6;

/** Local plate coordinates u, v in [-1, 1] → the isometric plane (x = A/2·(u − v), y = B/2·(u + v)). */
const plane = (cy: number, dy = 0) => `translate(0 ${dy}) matrix(${A / 2} ${B / 2} ${-A / 2} ${B / 2} ${CX} ${cy})`;

const colour = (k: number, alpha?: number) => (alpha === undefined ? `hsl(var(--stack-${k}))` : `hsl(var(--stack-${k}) / ${alpha})`);

type PlateState = "active" | "read" | "ahead" | "static";

const NS = { vectorEffect: "non-scaling-stroke" } as const;

/** What each layer measures, drawn on its plate. Shapes only, in local coordinates. */
const Glyph = ({ level, ink, fill }: { level: string; ink: string; fill: string }) => {
  const line = { stroke: ink, strokeWidth: 1, fill: "none", ...NS } as const;
  const box = (x: number, y: number, w: number, h: number, solid = false, r = 0.05): ReactNode => (
    <rect x={x} y={y} width={w} height={h} rx={r} style={{ ...line, fill: solid ? fill : "none" }} />
  );
  switch (level) {
    case "Layer 5": // ablation: one component switched off, the KPI it moves
      return (
        <g>
          {box(-0.75, -0.7, 0.55, 0.24, false, 0.12)}
          <circle cx={-0.61} cy={-0.58} r={0.08} style={{ ...line, fill: "none" }} />
          {box(-0.75, -0.3, 0.55, 0.24, true, 0.12)}
          <circle cx={-0.34} cy={-0.18} r={0.08} style={{ ...line, fill: ink }} />
          {box(0.05, -0.15, 0.14, 0.55, true, 0.02)}
          {box(0.27, 0.05, 0.14, 0.35, false, 0.02)}
          {box(0.49, -0.35, 0.14, 0.75, true, 0.02)}
        </g>
      );
    case "Layer 4": // recall: five passages handed to the model, two of them noise
      return (
        <g>
          {box(-0.75, -0.75, 1.5, 0.22, false, 0.1)}
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>{box(-0.75 + i * 0.31, -0.3, 0.24, 0.8, i < 3, 0.04)}</g>
          ))}
        </g>
      );
    case "Layer 3": // the manager's free-text reply, parsed into accept, modify, reject
      return (
        <g>
          {box(-0.75, -0.75, 1.1, 0.55, false, 0.08)}
          <path d="M -0.55 -0.2 L -0.6 -0.05 L -0.4 -0.2" style={line} />
          <path d="M -0.6 -0.58 H 0.15 M -0.6 -0.4 H -0.05" style={line} />
          {box(-0.75, 0.15, 0.42, 0.2, true, 0.1)}
          {box(-0.24, 0.15, 0.42, 0.2, false, 0.1)}
          {box(0.27, 0.15, 0.42, 0.2, false, 0.1)}
        </g>
      );
    case "Layer 2": // the answer, checked: follows the procedure, cites it, refuses when it must
      return (
        <g>
          {box(-0.75, -0.75, 1.5, 1.4, false, 0.08)}
          {[-0.5, -0.1, 0.3].map((y) => (
            <g key={y}>
              {box(-0.6, y, 0.2, 0.2, true, 0.03)}
              <path d={`M -0.25 ${y + 0.1} H 0.5`} style={line} />
            </g>
          ))}
        </g>
      );
    case "Layer 1": // forecast against realised covers
      return (
        <g>
          <path d="M -0.75 -0.75 V 0.6 H 0.75" style={line} />
          <path d="M -0.65 0.35 L -0.3 0.05 L 0.05 0.15 L 0.4 -0.3 L 0.7 -0.45" style={{ ...line, stroke: ink, strokeWidth: 1.6 }} />
          <path d="M -0.65 0.45 L -0.3 0.12 L 0.05 0.28 L 0.4 -0.18 L 0.7 -0.3" style={{ ...line, opacity: 0.55 }} />
        </g>
      );
    default: // the base: a set of cases with known answers, and the written failure definitions
      return (
        <g>
          {[0, 1, 2].map((c) =>
            [0, 1].map((r) => <g key={`${c}-${r}`}>{box(-0.75 + c * 0.52, -0.75 + r * 0.5, 0.42, 0.38, (c + r) % 2 === 0, 0.05)}</g>),
          )}
          {box(-0.75, 0.35, 1.5, 0.3, false, 0.08)}
          <path d="M -0.6 0.42 L -0.45 0.58 M -0.45 0.42 L -0.6 0.58" style={line} />
        </g>
      );
  }
};

const Plate = ({ k, cy, state, level }: { k: number; cy: number; state: PlateState; level: string }) => {
  const lit = state === "active" || state === "static";
  const read = state === "read";
  const stroke = lit ? colour(k) : "hsl(var(--outline-variant))";
  const strokeOpacity = read ? 0.3 : lit ? 1 : 0.55;
  const face = (dy: number, fill: string, withStroke: boolean) => (
    <rect
      transform={plane(cy, dy)}
      x={-1}
      y={-1}
      width={2}
      height={2}
      rx={0.14}
      style={{ fill, stroke: withStroke ? stroke : "none", strokeOpacity, strokeWidth: lit ? 1.4 : 1, ...NS }}
    />
  );
  const side = read ? "none" : lit ? colour(k, state === "active" ? 1 : 0.85) : "hsl(var(--surface-container))";
  const top = read ? "none" : "hsl(var(--surface-container-lowest))";
  const slabs = read ? [EDGE] : [EDGE, EDGE * 0.75, EDGE * 0.5, EDGE * 0.25];
  return (
    <g>
      {slabs.map((d, i) => (
        <g key={d}>{face(d, side, i === 0)}</g>
      ))}
      {face(0, top, true)}
      {lit && face(0, colour(k, state === "active" ? 0.1 : 0.06), false)}
      {!read && (
        <g transform={plane(cy)} style={{ opacity: lit ? 1 : 0.45 }}>
          <Glyph level={level} ink={lit ? colour(k) : "hsl(var(--outline-variant))"} fill={lit ? colour(k, 0.28) : "hsl(var(--surface-container))"} />
        </g>
      )}
    </g>
  );
};

/** The drawing and the level names beside it. `active` is null in the static version: every plate in colour. */
const StackFigure = ({ layers, active, pinned = false }: { layers: PyramidLayer[]; active: number | null; pinned?: boolean }) => {
  const n = layers.length;
  const h = viewHeight(n);
  const stateOf = (k: number): PlateState => (active === null ? "static" : k === active ? "active" : k < active ? "read" : "ahead");
  const offset = (k: number) => (active === null ? 0 : k === active ? -LIFT : k < active ? -ROOM : 0);
  const labelW = 120;
  return (
    <div
      className="relative mx-auto w-full max-w-[34rem]"
      style={{
        aspectRatio: `${W + labelW} / ${h}`,
        // Pinned, the figure also fits the height left between the header and the dock.
        ...(pinned ? { width: `min(100%, calc((100svh - 8rem - var(--rose-dock-reserve, 0px)) * ${((W + labelW) / h).toFixed(3)}))` } : {}),
      }}
    >
      <svg viewBox={`0 0 ${W} ${h}`} aria-hidden="true" className="absolute right-0 top-0 h-full overflow-visible" style={{ width: `${(W / (W + labelW)) * 100}%` }}>
        {/* Drawn from the base up, so each plate covers the one below it. */}
        {[...layers.keys()].reverse().map((k) => (
          <g key={layers[k].level} style={{ transform: `translateY(${offset(k)}px)`, transition: "transform 600ms cubic-bezier(0.4, 0, 0.2, 1)" }}>
            <Plate k={k} cy={plateY(k)} state={stateOf(k)} level={layers[k].level} />
          </g>
        ))}
      </svg>
      <ol aria-hidden="true" className="m-0 list-none p-0">
        {layers.map((layer, k) => (
          <li
            key={layer.level}
            className={cn(
              "absolute left-0 font-label text-[13px] uppercase leading-none tracking-[0.16em] transition-[color,opacity] duration-500",
              stateOf(k) === "read" ? "opacity-40" : "",
              stateOf(k) === "ahead" ? "text-on-surface-variant" : "",
            )}
            style={{
              top: `${((plateY(k) + offset(k)) / h) * 100}%`,
              transform: "translateY(-50%)",
              transition: "top 600ms cubic-bezier(0.4, 0, 0.2, 1), opacity 500ms",
              color: stateOf(k) === "active" || stateOf(k) === "static" ? colour(k) : undefined,
            }}
          >
            {layer.level}
          </li>
        ))}
      </ol>
    </div>
  );
};

const ICONS: Record<string, string> = {
  "Layer 5": "toggle_on",
  "Layer 4": "manage_search",
  "Layer 3": "forum",
  "Layer 2": "fact_check",
  "Layer 1": "show_chart",
  Base: "dataset",
};

const Badge = ({ layer, k, lit, small = false }: { layer: PyramidLayer; k: number; lit: boolean; small?: boolean }) => (
  <span
    className={cn("inline-flex shrink-0", small ? "h-7 w-7" : "h-9 w-9", " items-center justify-center rounded-lg transition-colors duration-500", lit ? "text-white" : "bg-surface-container-lowest text-on-surface-variant")}
    style={lit ? { backgroundColor: colour(k) } : undefined}
  >
    <Icon name={ICONS[layer.level] ?? "layers"} className={cn(small ? "text-[17px]" : "text-[20px]", "leading-none")} />
  </span>
);

const Facts = ({ layer }: { layer: PyramidLayer }) => (
  <>
    {layer.detail && <p className="mt-2.5 font-body text-[15px] font-normal leading-normal text-on-surface-variant">{layer.detail}</p>}
    <dl className="mt-2.5 grid gap-x-4 gap-y-2 sm:grid-cols-[3fr_2fr]">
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

const Title = ({ layer, k }: { layer: PyramidLayer; k: number }) => (
  <span className="flex items-center gap-3">
    <Badge layer={layer} k={k} lit />
    <span className="min-w-0">
      <span className="block">
        <span className="font-label text-[13px] uppercase tracking-[0.16em] text-secondary">
          {layer.level}
          {layer.base && <span className="sr-only"> (foundation)</span>}
        </span>
        <span className="ml-2 font-headline text-xl text-heading">{layer.name}</span>
      </span>
      {layer.note && <span className="block font-body text-[14px] font-normal text-on-surface-variant">{layer.note}</span>}
    </span>
  </span>
);

const LIST_LABEL = "Layered model, from the top layer to the foundation";

/** Every layer open, in reading order. Each item is the section the dock follows. */
const StaticStack = ({ layers }: { layers: PyramidLayer[] }) => (
  <div className="grid gap-10 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] md:items-start">
    <StackFigure layers={layers} active={null} />
    <ol aria-label={LIST_LABEL} className="m-0 list-none space-y-4 p-0">
      {layers.map((layer, k) => (
        <li
          key={layer.level}
          id={layerStepId(layer.level)}
          data-rose-section={layerStepId(layer.level)}
          data-rose-heading={layer.name}
          className="scroll-mt-28 rounded-2xl bg-surface-container-low p-5"
        >
          <Title layer={layer} k={k} />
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
        className="sticky top-24 grid h-[calc(100svh-6rem)] grid-cols-[minmax(0,32rem)_minmax(0,1fr)] items-center gap-10"
        style={{ paddingBottom: "var(--rose-dock-reserve, 0px)" }}
      >
        <StackFigure layers={layers} active={active} pinned />
        <ol aria-label={LIST_LABEL} className="m-0 list-none space-y-1.5 p-0">
          {layers.map((layer, k) => {
            const open = k === active;
            return (
              <li key={layer.level}>
                <div className={cn("rounded-2xl transition-colors duration-500", open ? "bg-surface-container-low px-5 py-3.5" : "bg-surface-container-low/60")}>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`${layerStepId(layer.level)}-facts`}
                    onClick={() => go(k)}
                    className={cn("block w-full rounded-2xl text-left", open ? "" : "px-4 py-1 hover:bg-surface-container")}
                  >
                    {open ? (
                      <Title layer={layer} k={k} />
                    ) : (
                      <span className="flex items-center gap-3">
                        <Badge layer={layer} k={k} lit={false} small />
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
  return (
    <div data-layer-stack className="not-italic">
      {pinned ? <PinnedStack layers={layers} /> : <StaticStack layers={layers} />}
      <div data-rose-section-end aria-hidden="true" />
    </div>
  );
};

export default LayerStack;
