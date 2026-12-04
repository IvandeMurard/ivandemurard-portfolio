export type CvRole = {
  title: string;
  dates: string;
  context: string;
  bullets: string[];
};

export type CvSkill = { label: string; text: string };

export const CV = {
  name: "Ivan de Murard",
  title: "AI Product Builder",
  location: "Paris (open to relocation)",
  email: "ivandemurard@gmail.com",
  website: "ivandemurard.com",
  github: "github.com/IvandeMurard",
  summary:
    "Around five years of experience across IT projects, SaaS implementation, customer success and entrepreneurship. Currently exploring AI-enabled operational services through hands-on product building, directing AI coding agents.",
  founder: [
    {
      title: "AI Product Builder · Independent project",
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
      context: "Address-level context for commercial location decisions in Paris, built on open data.",
      bullets: [
        "Product and data design, built by directing AI coding agents. A person and an AI agent see the same figures, sources and confidence levels.",
        "Published MCP server (npm paris-compass-mcp, listed in the MCP registry).",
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
        "Led the scoping: existing systems, business requirements and target architecture.",
        "Defined functional requirements for food and beverage, tenancy management and billing with business teams and external software vendors; worked on a no-code proof of concept for food and beverage.",
        "Coordinated stakeholders, project governance (including a RACI), system interfaces, vendor contractual requirements and budget monitoring with IT leadership.",
        "Coordinated the pilot and the delivery of the initial solution, trained key users and prepared the multi-site rollout plan.",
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
        "Coordinated with business teams, IT, Product and Sales: ongoing support, product feedback and collaboration on upsell and cross-sell opportunities.",
      ],
    },
  ] satisfies CvRole[],
  skills: [
    { label: "AI & agentic systems", text: "multi-agent architecture, MCP, RAG, orchestration, evaluation by design, human-in-the-loop." },
    { label: "Build & ship", text: "Claude Code, FastAPI, PostgreSQL, REST APIs, OAuth2, n8n, Make, Docker, Fly.io." },
    { label: "Discovery & delivery", text: "0-to-1 discovery (OST), workflow mapping, adoption metrics, Shape Up, Kanban." },
    { label: "Cross-functional leadership", text: "stakeholder coordination up to leadership level, change management, training across technical and non-technical teams." },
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