import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { AtriumHeader } from "./AtriumHeader";
import { Footer } from "./Footer";
import { SectionRail, type RailSection } from "./SectionRail";
import { PageLight } from "@/components/PageLight";
import { RoseDock } from "@/components/rose/RoseDock";
import { SourceContextLine } from "./SourceContextLine";
import { usePreviewMode } from "@/hooks/usePreviewMode";
import { useRevealHash } from "@/hooks/useRevealHash";

/** The case studies that end on a tint of their own (see .case-bg in index.css). */
export type CaseTint = "tacet" | "anima" | "lore" | "compass" | "sonor";

interface SiteLayoutProps {
  children: React.ReactNode;
  /** Puts the page's content on the gradient from the surface to this project's tint. */
  caseTint?: CaseTint;
  title?: string;
  sections?: RailSection[];
  showFooter?: boolean;
  /** false on the pages that end without the Contact block (/privacy, /contact, a missing page): the footer then
   * draws its own passage into the navy and carries "Send feedback". Every other page ends on ContactBlock. */
  contact?: boolean;
}

export const SiteLayout = ({ children, title, sections, showFooter = true, contact = true, caseTint }: SiteLayoutProps) => {
  const { pathname } = useLocation();
  usePreviewMode();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);
  useRevealHash();

  useEffect(() => {
    // Only a fallback: pages that render <Seo> own their own title.
    if (title) document.title = `${title} · Ivan de Murard`;
  }, [title]);


  return (
    <div className="relative min-h-screen flex flex-col bg-surface text-on-surface">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-md focus:bg-primary focus:text-on-primary focus:shadow-lg focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-secondary"
      >
        Skip to content
      </a>
      <PageLight />
      <div className="relative z-50" style={{ viewTransitionName: "site-header" }}>
        <AtriumHeader />
      </div>
      <SourceContextLine />
      <SectionRail sections={sections} />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {caseTint ? <div className="case-bg" data-case={caseTint}>{children}</div> : children}
      </main>
      {showFooter
        ? <div style={{ viewTransitionName: "site-footer" }}><Footer standalone={!contact} /></div>
        // No footer to carry the reserve for the Rose dock (set in RoseDock): a spacer keeps the last lines clear of it.
        : <div aria-hidden="true" style={{ height: "var(--rose-dock-reserve, 0px)" }} />}
      <RoseDock />
    </div>
  );
};

export default SiteLayout;

