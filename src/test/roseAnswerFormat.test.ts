import { describe, it, expect } from "vitest";
import { getRoseSystemPrompt } from "../../supabase/functions/_shared/rose-context";

describe("Rose answer format", () => {
  it("asks for the key idea in bold, once, and no other bold", async () => {
    const prompt = await getRoseSystemPrompt({ page: { path: "/aetherix" }, question: "What has been built?" });
    expect(prompt).toContain("Put the key idea of the answer in bold once: a short phrase, not a whole sentence. No other bold.");
  });

  // Ivan, 12 Dec 2026: answers came back as one block of text. The expectation changed with the rule he approved.
  it("asks for one answering sentence, then two or three short bullets, and no long paragraph", async () => {
    const prompt = await getRoseSystemPrompt({ page: { path: "/aetherix" }, question: "What has been built?" });
    expect(prompt).toContain("open with one sentence that answers, then two or three bullets, one idea each, under 20 words each");
    expect(prompt).toContain("Never write a paragraph of more than two sentences.");
    expect(prompt).not.toContain("Default to one short paragraph");
  });
});
