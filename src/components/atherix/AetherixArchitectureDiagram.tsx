import { Icon } from "@/components/ui/Icon";

/**
 * Architecture illustration of the real Aetherix pipeline.
 * Mirrors the mermaid graph from the repo README:
 *   External signals → Fat Backend (FastAPI) → Intelligence layers → Delivery
 */
export const AetherixArchitectureDiagram = () => {
  const internalContext = [
    { icon: "hotel", title: "Apaleo PMS", sub: "OAuth, MCP read" },
    { icon: "receipt", title: "POS", sub: "Outcome data · target, not live" },
  ];
  const externalContext = [
    { icon: "cloud", title: "Weather", sub: "Open Meteo" },
    { icon: "event", title: "Events", sub: "PredictHQ" },
    { icon: "forum", title: "Social sentiment", sub: "Web, reviews" },
  ];
  const backend = [
    { icon: "sync", title: "PMS Sync", sub: "Capture rate" },
    { icon: "insights", title: "Prophet", sub: "Forecast & staffing" },
    { icon: "auto_awesome", title: "Claude Sonnet", sub: "Reasoning, fallback Gemini/GPT" },
    { icon: "verified", title: "Explainability", sub: "Why? service" },
  ];
  const intelligence = [
    { icon: "dns", title: "Supabase", sub: "Operational data" },
    { icon: "memory", title: "pgvector", sub: "Per-hotel memory" },
    { icon: "hive", title: "Hive Memory", sub: "Anonymized peers" },
    { icon: "model_training", title: "LLMProvider", sub: "Claude Sonnet · Gemini · GPT" },
  ];
  const delivery = [
    { icon: "chat", title: "WhatsApp push" },
    { icon: "task_alt", title: "One-tap human approval" },
  ];

  return (
    <div className="relative w-full h-full p-6 md:p-10 bg-surface-container-lowest flex flex-col gap-8 overflow-hidden">
      {/* Soft gold halo background */}
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full gold-halo opacity-40 halo-drift"
      />

      <div className="relative z-10 flex flex-col gap-6">
        {/* Caption row */}
        <div className="grid grid-cols-3 gap-6 text-center">
          <span className="font-label uppercase tracking-[0.2em] text-kicker text-secondary">Context inputs</span>
          <span className="font-label uppercase tracking-[0.2em] text-kicker text-secondary">Fat backend, FastAPI</span>
          <span className="font-label uppercase tracking-[0.2em] text-kicker text-secondary">Intelligence layers</span>
        </div>

        {/* Three columns */}
        <div className="grid grid-cols-3 gap-4 md:gap-6 items-stretch">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <span className="font-label uppercase tracking-[0.18em] text-kicker text-on-surface-variant">Internal context</span>
              <Column items={internalContext} delay={0} />
            </div>
            <div className="flex flex-col gap-2">
              <span className="font-label uppercase tracking-[0.18em] text-kicker text-on-surface-variant">External context</span>
              <Column items={externalContext} delay={80} />
            </div>
          </div>
          <Column items={backend} delay={120} accent />
          <Column items={intelligence} delay={240} />
        </div>

        {/* Intelligence → MCP connector */}
        <div className="flex justify-center">
          <div
            className="divider-fall mcp-pulse-track h-10"
            style={{ ["--reveal-delay" as string]: "360ms", ["--pulse-delay" as string]: "0ms" }}
          />
        </div>

        {/* Outbound MCP server (in progress) */}
        <div className="flex justify-center">
          <div
            data-reveal-child
            style={{ ["--reveal-delay" as string]: "440ms" }}
            className="relative flex items-center gap-3 px-5 py-3 border border-dashed border-secondary rounded-xl bg-surface-container-low/70 backdrop-blur-sm max-w-sm w-full"
          >
            <div className="w-9 h-9 rounded-full border border-secondary flex items-center justify-center shrink-0">
              <Icon name="hub" className="text-on-surface-variant text-lg" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-headline italic text-heading text-base md:text-lg leading-tight">MCP server</p>
              <p className="text-kicker uppercase tracking-widest text-secondary mt-0.5">Three atomic tools, multi-tenant</p>
            </div>
            <span className="font-label uppercase tracking-[0.18em] text-kicker text-secondary shrink-0">Three atomic tools</span>
          </div>
        </div>

        {/* MCP → delivery channels connectors */}
        <div className="grid grid-cols-2 gap-4 md:gap-6 px-8">
          <div className="flex justify-center">
            <div
              className="divider-fall mcp-pulse-track h-8"
              style={{ ["--reveal-delay" as string]: "500ms", ["--pulse-delay" as string]: "1300ms" }}
            />
          </div>
          <div className="flex justify-center">
            <div
              className="divider-fall mcp-pulse-track h-8"
              style={{ ["--reveal-delay" as string]: "500ms", ["--pulse-delay" as string]: "2600ms" }}
            />
          </div>
        </div>

        {/* Delivery row */}
        <div className="grid grid-cols-2 gap-4 md:gap-6">
          {delivery.map((d, i) => (
            <div
              key={d.title}
              data-reveal-child
              style={{ ["--reveal-delay" as string]: `${560 + i * 80}ms` }}
              className="flex items-center gap-3 px-4 py-3 border border-outline-variant rounded-xl bg-surface/80 backdrop-blur-sm"
            >
              <div className="w-9 h-9 rounded-full border border-secondary flex items-center justify-center">
                <Icon name={d.icon} className="text-on-surface-variant text-lg" />
              </div>
              <span className="font-headline italic text-heading text-base md:text-lg">{d.title}</span>
            </div>
          ))}
        </div>

        <p className="font-label uppercase tracking-[0.25em] text-kicker text-on-surface-variant text-center pt-2">
          Numerical · Semantic · Cognitive · Reasoning · Action
        </p>
      </div>
    </div>
  );
};

const Column = ({
  items,
  delay,
  accent = false,
}: {
  items: { icon: string; title: string; sub: string }[];
  delay: number;
  accent?: boolean;
}) => (
  <div className="flex flex-col gap-3">
    {items.map((it, i) => (
      <div
        key={it.title}
        data-reveal-child
        style={{ ["--reveal-delay" as string]: `${delay + i * 70}ms` }}
        className={`flex items-start gap-3 px-3 py-3 rounded-lg border ${
          accent
            ? "border-secondary bg-surface-container-low/70"
            : "border-outline-variant bg-surface/60"
        } backdrop-blur-sm`}
      >
        <div className="w-8 h-8 rounded-full border border-outline-variant bg-surface flex items-center justify-center shrink-0">
          <Icon name={it.icon} className="text-on-surface-variant text-base" />
        </div>
        <div className="min-w-0">
          <p className="font-headline italic text-heading text-sm md:text-base leading-tight truncate">{it.title}</p>
          <p className="text-kicker uppercase tracking-widest text-secondary mt-0.5 truncate">{it.sub}</p>
        </div>
      </div>
    ))}
  </div>
);

export default AetherixArchitectureDiagram;
