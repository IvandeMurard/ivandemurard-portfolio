import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

// The Aetherix CI gate runs on synthetic scenarios; only the public restaurant benchmark is real data.
// The page says the scenarios run when the decision code changes and that the forecast check uses synthetic data.
// The test keeps the guard that holds whatever the wording: the gate is never described as real-world.
describe("Aetherix CI gate wording", () => {
  it("never calls the gate's scenarios real-world", () => {
    for (const file of ["public/aetherix.md", "src/pages/Atherix.tsx", "src/content/aetherixCase.ts"]) {
      const text = readFileSync(file, "utf8");
      expect(text).not.toContain("fixed set of real-world scenarios");
    }
  });

  // Known skip (4 Dec 2026): the validated About rewrite removes the "What I'm building" list that carried this
  // blurb. The test below keeps the part that still holds. For Ivan to confirm or replace.
  it.skip("the Atrium blurb states today's stage and the snapshot matches it", () => {
    const blurb = "Built to forecast covers every day from each hotel's own data. Today: evaluated on historical data and staged on the Apaleo sandbox; staffing and waste outcomes are pilot hypotheses, not measured results.";
    expect(readFileSync("src/content/site.ts", "utf8")).toContain(blurb);
    expect(readFileSync("prerendered/atrium.html", "utf8")).toContain(blurb);
    expect(readFileSync("prerendered/atrium.html", "utf8")).not.toContain("against real data");
  });

  it("the About snapshot states the pre-pilot limits", () => {
    const html = readFileSync("prerendered/atrium.html", "utf8");
    expect(html).toContain("It is pre-pilot, built and tested on the Apaleo sandbox and on public restaurant data");
    expect(html).toContain("no hotel and no real user yet");
    expect(html).not.toContain("against real data");
  });
});
