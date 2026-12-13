import { useLocation } from "react-router-dom";
import { TransitionLink as Link } from "@/hooks/useViewTransition";
import { Mail, Calendar, Linkedin, Github } from "lucide-react";
import { SOCIAL_LINKS } from "@/content/site";
import { useTrackClick } from "@/hooks/useTrackClick";
import { PressMark } from "./PressMark";
import { externalName } from "@/components/ui/ExternalMark";
import { FeedbackLink } from "@/components/feedback/FeedbackDialog";


const ICON_LINKS = [
  { label: "Email", href: SOCIAL_LINKS.email, Icon: Mail, external: false, kind: "contact" as const },
  { label: "Book a call", href: SOCIAL_LINKS.schedule, Icon: Calendar, external: true, kind: "contact" as const },
  { label: "LinkedIn", href: SOCIAL_LINKS.linkedin, Icon: Linkedin, external: true, kind: "social" as const },
  { label: "GitHub", href: SOCIAL_LINKS.github, Icon: Github, external: true, kind: "social" as const },
];

export const Footer = () => {
  const track = useTrackClick();
  const { pathname } = useLocation();
  // Pages ending on an inverted closing room skip the colophon to avoid a second goodbye.
  const CLOSING_ROOMS = ["/aetherix", "/tacet", "/sonor", "/compass", "/lore", "/anima", "/architecture", "/cv", "/journal"];
  const showColophon = pathname !== "/" && !pathname.startsWith("/contact") && !CLOSING_ROOMS.includes(pathname);

  return (
    <footer className="w-full border-t border-outline-variant bg-surface-container-low pt-8 pb-[max(2rem,var(--rose-dock-reserve,0px))] md:pt-10 md:pb-[max(2.5rem,var(--rose-dock-reserve,0px))]">
      <div className="w-full max-w-screen-2xl mx-auto px-6 md:px-12">
        {showColophon && (
          <div className="group mx-auto max-w-xl pb-10 mb-8 border-b border-outline-variant text-center md:pb-14 md:mb-10">
            <PressMark className="mx-auto h-32 w-auto text-outline transition-colors duration-700 group-hover:text-secondary md:h-40" />
            <p className="mt-6 font-display text-xl italic text-on-surface md:text-2xl">
              Thank you for your time.
            </p>
            <p className="mt-5 font-label text-kicker uppercase tracking-[0.2em] text-on-surface-variant">
              Conceived and crafted in Paris · Built 0→1
            </p>
          </div>
        )}
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col items-center gap-3 md:items-start">
            <Link
              to="/agents"
              className="group inline-flex items-center gap-2 rounded-sm border border-outline-variant px-3 py-1.5 font-mono text-meta tracking-[0.04em] text-primary hover:border-secondary hover:text-secondary transition-colors"
            >
              <span aria-hidden className="text-secondary">&gt;</span>
              For agents · MCP and Markdown
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
            <p className="font-label uppercase tracking-[0.2em] text-kicker text-on-surface-variant">
              © {new Date().getFullYear()} Ivan de Murard · Curated with Care ·{" "}
              <Link to="/cv" className="underline decoration-outline-variant underline-offset-4 hover:text-primary hover:decoration-primary transition-colors">
                Curriculum Vitae
              </Link>{" "}·{" "}
              <Link to="/architecture" className="underline decoration-outline-variant underline-offset-4 hover:text-primary hover:decoration-primary transition-colors">
                Architecture
              </Link>{" "}·{" "}
              <Link to="/privacy" className="underline decoration-outline-variant underline-offset-4 hover:text-primary hover:decoration-primary transition-colors">
                Privacy
              </Link>
            </p>
            <FeedbackLink className="font-body text-meta text-on-surface-variant underline decoration-outline-variant underline-offset-4 hover:text-primary hover:decoration-primary transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-secondary" />
          </div>
          <div className="flex items-center gap-8">
            {ICON_LINKS.map(({ label, href, Icon, external, kind }) => (
              <a
                key={label}
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer" : undefined}
                aria-label={external ? externalName(label) : label}
                title={label}
                onClick={() => track({ label, href, kind })}
                className="text-on-surface-variant hover:text-secondary transition-all duration-500 hover:scale-110 inline-flex items-center justify-center min-h-[44px] min-w-[44px] -m-3 rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-secondary"
              >
                <Icon size={20} strokeWidth={1.5} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
