import { TransitionLink as Link } from "@/hooks/useViewTransition";
import { SOCIAL_LINKS } from "@/content/site";
import { useTrackClick } from "@/hooks/useTrackClick";
import { ExternalMark } from "@/components/ui/ExternalMark";
import { FeedbackLink } from "@/components/feedback/FeedbackDialog";
import { CompassRose } from "@/components/rose/CompassRose";
import { Blend } from "./Blend";

type FooterLink = { label: string; to?: string; href?: string; kind?: "contact" | "social" };

// The footer's map of the site, three columns read left to right: the work, the person, the ways out.
const COLUMNS: { id: string; title: string; links: FooterLink[] }[] = [
  {
    id: "footer-work",
    title: "Work",
    links: [
      { label: "Case studies", to: "/case-studies" },
      { label: "Field Notes", to: "/journal" },
      { label: "Architecture", to: "/architecture" },
    ],
  },
  {
    id: "footer-ivan",
    title: "Ivan",
    links: [
      { label: "About", to: "/atrium" },
      { label: "Curriculum Vitae", to: "/cv" },
      { label: "Contact", to: "/contact" },
    ],
  },
  {
    id: "footer-elsewhere",
    title: "Elsewhere",
    links: [
      { label: "Book a call", href: SOCIAL_LINKS.schedule, kind: "contact" },
      { label: "LinkedIn", href: SOCIAL_LINKS.linkedin, kind: "social" },
      { label: "GitHub", href: SOCIAL_LINKS.github, kind: "social" },
    ],
  },
];

const LINK = "text-primary/90 hover:text-secondary transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-secondary";
const SMALL_LINK = "underline decoration-outline-variant/60 underline-offset-4 hover:text-primary hover:decoration-primary transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-secondary";

/**
 * The end of every page, on light stone by day and a warm deep black at night (--footer-ground), under the navy Contact
 * panel (Ivan, 14 Dec 2026: the two read apart, by shape and by colour). It sits on the site's grid, the one of the logo. Three levels, in this order: the sign-off under the
 * compass rose (the Rose dock's mark), the map of the site, then the small print.
 * standalone: no Contact block above (/privacy, /contact, a missing page). The footer then draws its own passage into
 * its ground and carries the "Send feedback" link, which otherwise sits in the Contact block.
 * The bottom padding keeps the last line clear of the collapsed Rose dock (--rose-dock-reserve, set by RoseDock).
 */
export const Footer = ({ standalone = false }: { standalone?: boolean }) => {
  const track = useTrackClick();
  return (
    <>
      {standalone && <Blend from="surface" to="footer-ground" height={80} />}
      <footer className="footer-ground w-full pb-[max(2rem,var(--rose-dock-reserve,0px))] md:pb-[max(2.5rem,var(--rose-dock-reserve,0px))]">
        <div className="mx-auto max-w-screen-2xl px-6 md:px-10">
          <div className="pt-6 md:pt-8">
            {/* 1. The sign-off */}
            <div className="group flex items-center gap-5">
              <CompassRose className="h-14 w-14 shrink-0 text-secondary transition-transform duration-[1200ms] ease-out motion-safe:group-hover:rotate-45 md:h-[72px] md:w-[72px]" />
              <div>
                <p className="font-headline text-[26px] italic leading-tight text-heading md:text-[34px]">Thank you for your time.</p>
                <p className="mt-2 font-label text-kicker uppercase tracking-[0.2em] text-on-surface-variant">
                  Conceived and crafted in Paris · Built 0→1
                </p>
              </div>
            </div>

            {/* 2. The map of the site */}
            <nav aria-label="Footer" className="mt-12 grid max-w-3xl grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 md:mt-14">
              {COLUMNS.map((col) => (
                <div key={col.id}>
                  <p id={col.id} className="font-mono text-kicker uppercase tracking-[0.12em] text-secondary">{col.title}</p>
                  <ul aria-labelledby={col.id} className="mt-4 space-y-3 font-body text-[15px]">
                    {col.links.map((l) => (
                      <li key={l.label}>
                        {l.to ? (
                          <Link to={l.to} className={LINK}>{l.label}</Link>
                        ) : (
                          <a href={l.href} target="_blank" rel="noopener noreferrer" className={LINK}
                            onClick={() => track({ label: l.label, href: l.href!, kind: l.kind ?? "social" })}>
                            <ExternalMark>{l.label}</ExternalMark>
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>

            {/* 3. The small print */}
            <div className="mt-12 flex flex-col gap-3 border-t border-outline-variant/30 pt-6 font-label text-kicker uppercase tracking-[0.2em] text-on-surface-variant md:mt-14 md:flex-row md:flex-wrap md:items-center md:justify-between">
              <p>© {new Date().getFullYear()} Ivan de Murard · Curated with Care</p>
              <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Link to="/privacy" className={SMALL_LINK}>Privacy</Link>
                <Link to="/agents" className={SMALL_LINK}>For agents · MCP and Markdown</Link>
                <a href={SOCIAL_LINKS.email} className={SMALL_LINK} onClick={() => track({ label: "Email", href: SOCIAL_LINKS.email, kind: "contact" })}>Email</a>
                {standalone && <FeedbackLink className={`uppercase tracking-[0.2em] ${SMALL_LINK}`} />}
              </p>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
};

export default Footer;
