import { createContext, useContext, useRef, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Streamdown } from "streamdown";
import { referencePath } from "./roseMeasurement";
import { normalizeRoseText, roseCvHref } from "./roseAnswer";
import { internalSourceLabel, splitInternal } from "@/lib/sourceLinks";
import { captureOrigin, saveJump } from "@/lib/sourceJump";
import { getRoseOpen } from "./roseSession";
import { ExternalMark } from "@/components/ui/ExternalMark";

const ReferenceClick = createContext<((path: string) => void) | undefined>(undefined);

/**
 * Rose's assistant-message renderer, built on Streamdown (streaming-safe
 * Markdown parser, already used by ai-elements). Raw HTML is never rendered,
 * only https or site-relative links survive, and media/headings/tables are
 * flattened to plain text so model output cannot inject markup.
 */

/** Canonical routes Rose may link. First plain mention of each name is linked. */
export const ROSE_LINKS: Array<{ pattern: RegExp; to: string }> = [
  { pattern: /\bAetherix\b/, to: "/aetherix" },
  { pattern: /\bTacet\b/, to: "/tacet" },
  { pattern: /\bAnima\b/, to: "/anima" },
  { pattern: /\bCompass\b/, to: "/compass" },
  { pattern: /\bSonor\b/, to: "/sonor" },
  { pattern: /\bLore\b/, to: "/lore" },
  { pattern: /\bField Notes\b/, to: "/journal" },
];

const SAFE_HREF = /^(https:\/\/|http:\/\/|\/(?!\/))/i;

const ROSE_CANONICAL_PATHS: Record<string, string> = {
  "/agent-boundaries-aetherix": "/journal/agent-boundaries-aetherix",
  "/harnesses-graders-closed-loops": "/journal/harnesses-graders-closed-loops",
  "/whose-truth-is-the-ground-truth": "/journal/whose-truth-is-the-ground-truth",
  "/one-text-three-readers": "/journal/one-text-three-readers",
};

/** Correct only verified path aliases; never rewrite arbitrary model-supplied URLs. */
export const canonicalRoseHref = (href: string): string => {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const match = href.match(/^([^?#]+)(.*)$/);
  if (!match) return href;
  return (ROSE_CANONICAL_PATHS[match[1]] ?? match[1]) + match[2];
};


/** Links the first unlinked mention of each known project, outside code and existing links. */
export const linkifyProjects = (text: string): string => {
  let out = text;
  for (const { pattern, to } of ROSE_LINKS) {
    if (out.includes(`](${to})`)) continue;
    // Split out code spans and existing links so they are never touched.
    const segments = out.split(/(`[^`\n]*`|\[[^\]\n]*\]\([^)\n]*\))/);
    let done = false;
    out = segments
      .map((seg, i) => {
        if (done || i % 2 === 1) return seg;
        const m = pattern.exec(seg);
        if (!m) return seg;
        done = true;
        return `${seg.slice(0, m.index)}[${m[0]}](${to})${seg.slice(m.index + m[0].length)}`;
      })
      .join("");
  }
  return out;
};

const linkCls = "text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary";

const plainText = (node: ReactNode): string =>
  typeof node === "string" ? node : Array.isArray(node) ? node.map(plainText).join("") : "";

const RoseLink = ({ href, children }: ComponentProps<"a">) => {
  const onReference = useContext(ReferenceClick);
  const first = useRef<{ key: string; label: ReturnType<typeof internalSourceLabel> } | null>(null);
  if (!href || !SAFE_HREF.test(href)) return <span>{children}</span>;
  href = canonicalRoseHref(roseCvHref(href));
  const target = referencePath(href);
  if (href.startsWith("/")) {
    // A source link: "§ Section" or "§ Page title" where a registry knows the target, Rose's own text otherwise.
    const text = plainText(children);
    // Fixed at first render: if the registry loads later, this link keeps what it showed.
    const key = `${href}\u0000${text}`;
    if (!first.current || first.current.key !== key) first.current = { key, label: text ? internalSourceLabel(href, text) : { text } };
    const label = first.current.label;
    const dest = splitInternal(href);
    const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
      if (target) onReference?.(target);
      // Same tab only: a modified click opens elsewhere and leaves this page as it is.
      if (!dest || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const origin = captureOrigin();
      saveJump({ target: dest, samePage: origin.path === dest.path, origin });
      // Open dock on a narrow screen: it folds to its bar so the page it points to is in view.
      if (getRoseOpen()) window.dispatchEvent(new Event("rose:minimise"));
    };
    return (
      <Link to={href} onClick={onClick} className={linkCls} aria-label={label.full} title={label.title}>
        {text && label.text !== text ? label.text : children}
      </Link>
    );
  }
  const onClick = () => { if (target) onReference?.(target); };
  const text = plainText(children);
  return (
    <a href={href} onClick={onClick} target="_blank" rel="noopener noreferrer" className={linkCls}>
      <ExternalMark>{children}</ExternalMark>
    </a>
  );
};

const Plain = ({ children }: { children?: ReactNode }) => <p className="font-semibold">{children}</p>;

const components = {
  a: RoseLink,
  p: ({ children }: { children?: ReactNode }) => <p className="my-2 first:mt-0 last:mb-0">{children}</p>,
  // The one key phrase Rose bolds. At night it turns lamplight gold at 700 (index.css, .rose-strong): cream at 600 on
  // the dark dock read too close to the body text (Ivan, 12 Dec 2026).
  strong: ({ children }: { children?: ReactNode }) => <strong className="rose-strong font-semibold">{children}</strong>,
  ul: ({ children }: { children?: ReactNode }) => <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>,
  ol: ({ children }: { children?: ReactNode }) => <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>,
  li: ({ children }: { children?: ReactNode }) => <li>{children}</li>,
  code: ({ children }: { children?: ReactNode }) => (
    <code className="rounded bg-surface-variant px-1 py-0.5 font-mono text-[0.85em]">{children}</code>
  ),
  pre: ({ children }: { children?: ReactNode }) => <div className="my-2">{children}</div>,
  h1: Plain, h2: Plain, h3: Plain, h4: Plain, h5: Plain, h6: Plain,
  img: () => null,
  iframe: () => null,
  table: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
};

export const RoseMarkdown = ({ text, streaming = false, onReferenceClick }: { text: string; streaming?: boolean; onReferenceClick?: (path: string) => void }) => (
  <ReferenceClick.Provider value={onReferenceClick}>
  <Streamdown
    components={components as never}
    skipHtml
    mode={streaming ? "streaming" : "static"}
    className="text-sm text-on-surface"
  >
    {linkifyProjects(normalizeRoseText(text))}
  </Streamdown>
  </ReferenceClick.Provider>
);

/** Backwards-compatible helper used by tests and callers. */
export const renderRoseMarkdown = (text: string): ReactNode => <RoseMarkdown text={text} />;
