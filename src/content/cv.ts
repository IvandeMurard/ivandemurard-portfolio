export type CvRole = {
  title: string;
  dates: string;
  context: string;
  bullets: string[];
};

export type CvSkill = { label: string; text: string };

export const CV = {
  name: "Ivan de Murard",
  title: "AI Deployment · Product & Customer Success",
  location: "Paris (open to relocation)",
  email: "ivandemurard@gmail.com",
  website: "ivandemurard.com",
  github: "github.com/IvandeMurard",
  summary:
    "Around five years across IT projects, SaaS implementation, customer success and entrepreneurship. I take new tools from field scoping to pilot, training and daily use. I managed 22 European local authority accounts on a SaaS platform and led a meal ordering pilot that senior residence teams ended up using unaided. Today I design and test AI services for real workflows, directing AI coding agents.",
  founder: [
    {
      title: "Independent AI project",
      dates: "Nov 2025 – present",
      context:
        "Agentic AI for hospitality operations, starting with food and beverage forecasting and operational decision support.",
      bullets: [
        "Aetherix (F&B agent): building and testing it on the Apaleo sandbox and on publicly available restaurant data. Pre-pilot, with no live hotel deployment and no real users.",
        "Designing human-in-the-loop workflows, evaluation criteria and safeguards for operational recommendations.",
        "Public benchmark on the Kaggle Recruit dataset: lower mean error than a naive same-weekday baseline, median error about level and slightly worse for the next day. Not tested on hotel data.",
        "Anima (guest memory): synthetic proof of concept; real guest data gated behind a data-protection assessment.",
        "Preparing a pilot validation with hospitality professionals.",
      ],
    },
    {
      title: "Product Builder, Compass",
      dates: "2026 – present",
      context: "Due diligence for commercial locations in Paris: what happened at an address before someone signs a lease.",
      bullets: [
        "Joined three public sources (APUR shopfront census, BODACC legal notices, INSEE Sirene) into an address-level view of 85,418 commercial units, with source, date and confidence level on every figure.",
        "Published a read-only MCP server with six tools, so an AI agent queries the same evidence a person sees. Web demo on a sample of the 17th arrondissement.",
        "Set what the product refuses: no single score, no rent estimate, no figure without a public source. Built by directing AI coding agents.",
      ],
    },
    {
      title: "Co-founder & Product Manager, Sonor",
      dates: "2020 – 2022",
      context:
        "An entrepreneurial open-data project helping local authorities understand urban noise pollution.",
      bullets: [
        "Led discovery, requirements, roadmap prioritisation and MVP development, with 4 co-founders, plus one person who was both developer and data scientist (5 people).",
        "Ran business development with local authorities and institutional partners, from discovery to product presentations; no commercial contract was signed.",
        "Secured 20 000 € in grants with the founding team and developed a prototype with Matrice and Banque des Territoires.",
      ],
    },
  ] satisfies CvRole[],
  product: [
    {
      title: "IT Project Manager (Consultant) · Fortil for DomusVi",
      dates: "2024 – June 2025",
      context:
        "France's second-largest private for-profit nursing-home (EHPAD) group. SaaS migration and integration project for senior living residences and home care services.",
      bullets: [
        "Led the scoping of a SaaS migration and integration project (existing systems, target architecture) and co-wrote business requirements, including charge re-billing and multi-occupancy.",
        "Led a one-month proof of concept of a no-code meal ordering app in the Versailles residence: on-site and remote coaching and improvements from frontline feedback, until teams used it unaided.",
        "The Versailles restaurant model, as built into the app, was carried into the new SaaS platform and chosen by the steering committee to extend to other residences, with a few exceptions.",
        "Coordinated the pilot of the platform's first version in Bayonne and Versailles: test migration, key user training and multi-site rollout plan.",
        "Coordinated governance across seven directors, including the IT director and the deputy managing director as sponsor: RACI, software vendor follow-up, budget monitoring, contract and SLA preparation with legal.",
      ],
    },
    {
      title: "Customer Success Manager (Consultant) · ALTEN for Objenious",
      dates: "2023 – 2024",
      context:
        "Bouygues Telecom's B2B IoT business.",
      bullets: [
        "Managed customer billing and debt recovery for a portfolio of B2B IoT accounts, on a receivables scope of 1,9M €.",
        "Created a tracking dashboard and reconciled outstanding invoices with customer contracts to assess recoverability.",
        "Coordinated recovery actions, customer communication and escalations with Sales, Finance, IT and Legal, and reported progress to management.",
      ],
    },
    {
      title: "Customer Success Manager, Opendatasoft (now Huwise)",
      dates: "2022 – 2023",
      context:
        "SaaS platform for public open-data publishing.",
      bullets: [
        "Managed a portfolio of 22 European cities and metropolitan authorities across their open-data platform lifecycle.",
        "Led kick-offs, onboarding, training and adoption plans, and monitored usage and satisfaction; three customers in the adoption plan reached its milestones.",
        "Worked with Sales on upsell to higher subscription tiers, for more data volume and more seats, and relayed product feedback.",
      ],
    },
  ] satisfies CvRole[],
  skills: [
    { label: "Deployment & adoption", text: "scoping, pilots, user training, change management, adoption metrics, SaaS integration, 0-to-1 discovery (OST), Shape Up, Kanban." },
    { label: "Cross-functional leadership", text: "coordination up to executive level, software vendors, technical and non-technical teams." },
    { label: "AI & agentic systems", text: "multi-agent architecture, MCP, RAG, orchestration, evaluation by design, human-in-the-loop." },
    { label: "Build & ship", text: "Claude Code, FastAPI, PostgreSQL, REST APIs, OAuth2, n8n, Make, Docker, Fly.io." },
    { label: "Field", text: "front-of-house experience in restaurants (waiter, bartender, barista)." },
    { label: "Languages", text: "English fluent (TOEIC 980/990), French native." },
  ] satisfies CvSkill[],
  education: [
    "Intensive Product Management programme, Maestro · 2025",
    "Agricultural and agrifood management and entrepreneurship, IAE Caen · 2016 – 2017",
    "Master 1 programme in rural law and agricultural economics, IHEDREA · 2011 – 2016",
    "Course: Service Design, How to Design Integrated Service Experiences, Interaction Design Foundation · 2020",
  ],
} as const;

export const CV_PROJECT_LINKS: Record<string, string> = {
  Aetherix: "/aetherix",
  Anima: "/anima",
  Compass: "/compass",
  Sonor: "/sonor",
};