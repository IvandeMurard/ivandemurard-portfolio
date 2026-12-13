import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { fireEvent, render, screen } from "@testing-library/react";
import { ClickToLoadEmbed } from "@/components/ClickToLoadEmbed";

const read = (file: string) => readFileSync(file, "utf8");
const flat = (file: string) => read(file).replace(/\s+/g, " ");
const LOOM = "https://www.loom.com/embed/80aea87ed30245bdb4a0847abbda7aae";

describe("click-to-load embed", () => {
  it("requests nothing from the host before the visitor presses play", () => {
    const { container } = render(
      <div className="relative"><ClickToLoadEmbed src={LOOM} title="Sonor walkthrough" host="Loom" action="Play the walkthrough" /></div>,
    );
    expect(container.querySelector("iframe")).toBeNull();
    expect(container.innerHTML).not.toContain("loom.com");
    expect(screen.getByText(/The video is hosted by Loom\. It loads only when you press the button/)).toBeTruthy();
  });

  it("loads the iframe once the visitor presses play", () => {
    const { container } = render(
      <div className="relative"><ClickToLoadEmbed src={LOOM} title="Sonor walkthrough" host="Loom" action="Play the walkthrough" /></div>,
    );
    fireEvent.click(screen.getByRole("button", { name: /Play the walkthrough: Sonor walkthrough, loads from Loom/ }));
    const iframe = container.querySelector("iframe");
    expect(iframe?.getAttribute("src")).toBe(LOOM);
    expect(iframe?.getAttribute("title")).toBe("Sonor walkthrough");
  });

  it("the Sonor page embeds Loom and Figma only through it", () => {
    const sonor = flat("src/pages/Sonor.tsx");
    expect(sonor).toContain(`<ClickToLoadEmbed title="Sonor walkthrough" host="Loom" action="Play the walkthrough" src="${LOOM}" />`);
    expect(sonor).toContain('<ClickToLoadEmbed title="Sonor 2020 prototype" host="Figma" action="Open the prototype" noun="prototype" icon="touch_app" src={FIGMA_PROTOTYPE_URL} />');
    expect(sonor).not.toContain("<iframe");
  });

  it("names a prototype as a prototype", () => {
    render(<div className="relative"><ClickToLoadEmbed src="https://www.figma.com/embed" title="Sonor 2020 prototype" host="Figma" action="Open the prototype" noun="prototype" /></div>);
    expect(screen.getByText(/The prototype is hosted by Figma\./)).toBeTruthy();
  });
});

describe("self-hosted fonts", () => {
  const css = read("src/assets/fonts/fonts.css");

  it("the page asks nothing of Google Fonts", () => {
    const html = read("index.html");
    expect(html).not.toContain("fonts.googleapis.com");
    expect(html).not.toContain("fonts.gstatic.com");
    expect(read("src/main.tsx")).toContain('import "./assets/fonts/fonts.css";');
  });

  it("every font file the stylesheet names is in the repository", () => {
    const urls = [...css.matchAll(/url\(\.\/([^)]+)\)/g)].map((m) => m[1]);
    expect(urls.length).toBe(11);
    for (const file of urls) expect(existsSync(`src/assets/fonts/${file}`), file).toBe(true);
  });

  it("covers the families, styles and weights the site used from Google Fonts", () => {
    const faces = [...css.matchAll(/font-family: '([^']+)';\s*font-style: (\w+);\s*font-display: swap;\s*font-weight: ([\d ]+);/g)]
      .map((m) => `${m[1]}|${m[2]}|${m[3]}`);
    for (const face of [
      "Newsreader|normal|200 800",
      "Newsreader|italic|200 800",
      "Manrope|normal|200 800",
      "IBM Plex Mono|normal|400",
      "IBM Plex Mono|normal|500",
      "Material Symbols Outlined|normal|300",
    ]) expect(faces, face).toContain(face);
  });
});

describe("link-click retention and privacy notice", () => {
  it("the legitimate-interest note the privacy page cites exists", () => {
    const note = read("docs/privacy-legitimate-interest.md");
    expect(note).toContain("Legitimate interest assessment");
    expect(note).toContain("hello@ivandemurard.com");
  });

  it("a migration purges link clicks after 90 days", () => {
    const sql = read("drizzle/migrations/0015_link_clicks_retention.sql");
    expect(sql).toContain("cron.schedule('purge-old-link-clicks'");
    expect(sql).toContain("DELETE FROM public.link_clicks WHERE created_at < now() - interval '90 days'");
  });

  it("the privacy page states link clicks, embeds, providers and rights", () => {
    const privacy = flat("src/pages/Privacy.tsx");
    expect(privacy).toContain("These link-click records are deleted automatically after 90 days too.");
    expect(privacy).toContain("Each loads only when you press its button, and Loom or Figma may then set its own cookies under its own terms.");
    expect(privacy).toContain("Rose's answers are written by Google's Gemini model, through Google's paid API.");
    expect(privacy).toContain("Lovable's AI gateway, which reaches the same model, is kept as a backup.");
    expect(privacy).toContain("your questions can be processed outside the European Union");
    expect(privacy).toContain("all rest on Ivan's legitimate interest");
    expect(privacy).toContain("docs/privacy-legitimate-interest.md");
    expect(privacy).toContain("by writing to hello@ivandemurard.com");
    expect(privacy).not.toContain("ivandemurard@gmail.com");
    expect(privacy).toContain("You can also complain to the CNIL");
  });
});
