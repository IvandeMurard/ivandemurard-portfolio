// Copy of the feedback form (src/components/feedback/FeedbackDialog.tsx). Each entry point opens the form with its own
// question: the Aetherix close, the end of /rose (open question 01, "Value", in docs/rose-case-study.md), and the
// shared Contact block and footer everywhere else. Chosen by Ivan on 14 Dec 2026.
export const FEEDBACK = {
  link: "Send feedback",
  prompts: {
    general: "What was unclear, missing, or worth discussing?",
    aetherix: "What would you need to see before trying this in a hotel?",
    rose: "Did Rose's answers help you understand the work? What was missing?",
  },
  reply: "I'd like a reply",
  keepInTouch: "Ivan may keep my email in his contacts to stay in touch (optional)",
} as const;

export type FeedbackPrompt = keyof typeof FEEDBACK.prompts;
