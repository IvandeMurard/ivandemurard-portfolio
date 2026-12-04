import { defineTool } from "@lovable.dev/mcp-js";
import { CV } from "../../../content/cv";

const ABOUT = {
  name: "Ivan de Murard",
  site: "https://ivandemurard.com",
  focus:
    "Product builder working on agentic AI systems for hospitality and operations. Full-stack 0 to 1 craft, business value, human interactions.",
  track_record: [
    {
      range: "2024-2025",
      role: "IT Project Manager (Consultant)",
      company: "Fortil for DomusVi",
      outcome:
        "SaaS migration and integration project for senior living residences and home care services: scoping and co-written business requirements. Led a one-month proof of concept of DomResto, an existing no-code meal ordering app, in the Versailles residence, until teams used it unaided. The Versailles restaurant model, as built into the app, was carried into the new SaaS platform and chosen by the steering committee to extend to other residences, with a few exceptions. Coordinated the pilot of the platform's first version in Bayonne and Versailles (test migration, key user training, multi-site rollout plan) and governance across seven directors, including the IT director and the deputy managing director as sponsor, with vendor, contract and budget follow-up.",
    },
    {
      range: "2023-2024",
      role: "Customer Success Manager (Consultant)",
      company: "ALTEN for Objenious (Bouygues Telecom)",
      outcome:
        "Billing and debt recovery for B2B IoT accounts on a 1.9M EUR receivables scope: tracking dashboard, reconciliation with contracts, coordination with Sales, Finance, IT and Legal.",
    },
    {
      range: "2022-2023",
      role: "Customer Success Manager",
      company: "Opendatasoft",
      outcome:
        "Portfolio of 22 European cities and metropolitan authorities: kick-offs, onboarding, training and adoption plans. Three customers in the adoption plan reached its milestones. Worked with Sales on upsell to higher subscription tiers.",
    },
    {
      range: "2020-2022",
      role: "Co-founder & Product Manager",
      company: "Sonor",
      outcome:
        "Entrepreneurial open-data project on urban noise: discovery, MVP and prototype with Matrice and Banque des Territoires, 20K EUR in grants. No commercial contract signed.",
    },
  ],
  current_builds: ["Aetherix", "Tacet", "Lore", "Paris Compass"],
  cv: {
    page: "https://ivandemurard.com/cv",
    pdf: "https://ivandemurard.com/Ivan_de_Murard_CV.pdf",
    markdown: "https://ivandemurard.com/Ivan_de_Murard_CV.md",
    title: CV.title,
    location: CV.location,
    summary: CV.summary,
    founder_and_builder: CV.founder,
    product_and_customer_roles: CV.product,
    skills: CV.skills,
    education: CV.education,
  },
  links: {
    email: "ivandemurard@gmail.com",
    schedule: "https://cal.com/ivandemurard/discussion-and-introduction",
    linkedin: "https://www.linkedin.com/in/ivandemurard/",
    github: "https://github.com/IvandeMurard",
    x: "https://x.com/IvanMurard",
  },
};

export default defineTool({
  name: "get_about",
  title: "Get about & contact",
  description:
    "Return Ivan de Murard's professional bio and CV: focus, full experience, skills, education, current builds and contact links (email, schedule, LinkedIn, GitHub, X).",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: () => ({
    content: [{ type: "text", text: JSON.stringify(ABOUT, null, 2) }],
    structuredContent: ABOUT,
  }),
});
