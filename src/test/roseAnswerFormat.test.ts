import { describe, it, expect } from "vitest";
import { getRoseSystemPrompt } from "../../supabase/functions/_shared/rose-context";

describe("Rose answer format", () => {
  it("asks for the key idea in bold, once, and no other bold", async () => {
    const prompt = await getRoseSystemPrompt({ page: { path: "/aetherix" }, question: "What has been built?" });
    expect(prompt).toContain("Put the key idea of the answer in bold once: a short phrase, not a whole sentence. No other bold.");
    expect(prompt).toContain("Default to one short paragraph or up to three compact bullets");
  });
});
