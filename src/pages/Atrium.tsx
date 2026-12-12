import { SafeImage } from "@/components/SafeImage";
import { TransitionLink as Link } from "@/hooks/useViewTransition";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Seo } from "@/components/Seo";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/Reveal";
import { SectionDivider } from "@/components/SectionDivider";
import { STATUSES } from "@/content/statuses";
import portraitIvan from "@/assets/portrait-ivan.png";

const STEPS = [
  {
    n: "01",
    id: "operations-heading",
    title: "Understanding operations",
    body: "I have worked front of house in restaurants and venues. At Opendatasoft, as a Customer Success Manager, I looked after a portfolio of 22 European local authorities, from scoping and onboarding to daily support. At Objenious, Bouygues Telecom's IoT operator, I worked on billing and debt recovery. These roles taught me to start from how work is actually done.",
  },
  {
    n: "02",
    id: "products-heading",
    title: "Building products",
    body: "I co-founded Sonor, a SaaS and open-data product about urban noise, which we stopped in 2022 without a signed contract. At DomusVi, through Fortil, I managed a SaaS migration and integration project across three business lines: needs and specifications, vendor coordination, a pilot, delivery of a first version, key-user training and preparation of the national rollout.",
    link: { to: "/sonor", label: "Read the Sonor case study" },
  },
  {
    n: "03",
    id: "ai-services-heading",
    title: "Designing AI-enabled services",
    body: "Aetherix is my main AI project: a daily covers and staffing recommendation that a hotel manager can accept or reject. It is pre-pilot, built and tested on the Apaleo sandbox and on public restaurant data, with no hotel and no real user yet. I build it by directing AI coding agents, and I am responsible for what it claims.",
    link: { to: "/aetherix", label: "Read the Aetherix case study" },
    status: STATUSES.aetherix.word,
  },
];

const PRINCIPLES = [
  {
    title: "Real business value",
    body: "Every product I work on has to move a number that matters, such as operating cost, freed capacity or sharper decisions.",
  },
  {
    title: "Human interactions first",
    body: "Technology should give time back to people. The best automation lets a host be more present. Automation can also cost time: a tool that asks too often spends the attention it was meant to save. I weigh what it takes from people against what it removes.",
  },
  {
    title: "0 to 1 craft",
    body: "I connect digital interfaces with physical operations, so the experience holds together end to end.",
  },
];

const METHOD = [
  {
    title: "Problem analysis",
    body: "I start by understanding the context, the problem and the architecture, and I learn the field before designing.",
  },
  {
    title: "Build",
    body: "I pick the lightest stack and method that solve the job, then iterate on working prototypes.",
  },
  {
    title: "Continuous discovery",
    body: "I keep testing the vision and the roadmap against the market, the competition and weak signals.",
  },
  {
    title: "Documenting",
    body: "I keep a single source of truth, so context, decisions and learnings stay accessible.",
  },
];

const Atrium = () => (
  <SiteLayout title="About">
    <Seo
      title="About Ivan de Murard"
      description="From business operations to AI-enabled services. Ivan de Murard works across product, technology and operations, with a background in software implementation, customer success and entrepreneurship."
      path="/atrium"
      type="profile"
    />
    <div className="relative pt-24 md:pt-32 pb-24 md:pb-32">
      {/* Hero */}
      <section className="px-6 md:px-12 max-w-screen-2xl mx-auto mb-12 md:mb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 md:gap-16 items-center">
          <div className="lg:col-span-8">
            <span className="font-label uppercase tracking-[0.3em] text-[12px] text-secondary mb-8 block opacity-80">
              About
            </span>
            <h1 className="font-headline text-4xl md:text-6xl lg:text-7xl text-heading leading-[1.1] tracking-tight mb-10">
              From business operations to <em className="italic">AI-enabled services.</em>
            </h1>
            <p className="font-body text-lg md:text-2xl text-on-surface-variant max-w-3xl leading-relaxed">
              I work at the intersection of product, technology and operations. My background spans
              enterprise software implementation, customer success and entrepreneurship. Today, I
              design and test AI services for real operational workflows.
            </p>
          </div>
          <div className="lg:col-span-4 h-[340px] lg:h-[440px] relative">
            <div
              aria-hidden="true"
              className="absolute -inset-6 gold-halo opacity-50 pointer-events-none"
            />
            <div className="relative h-full w-full overflow-hidden ring-1 ring-secondary-fixed-dim/30">
              <SafeImage
                src={portraitIvan}
                alt="Ivan de Murard"
                className="h-full w-full object-cover"
                loading="eager"
              />
              <div className="absolute inset-3 border border-secondary pointer-events-none" />
            </div>
          </div>
        </div>
      </section>

      <SectionDivider />

      {/* Three steps */}
      <section className="max-w-3xl mx-auto px-6 md:px-12 mb-12 md:mb-16">
        <ol className="space-y-16 md:space-y-20">
          {STEPS.map((s) => (
            <Reveal as="li" key={s.n}>
              <span aria-hidden="true" className="font-mono text-sm text-secondary mb-3 block">
                {s.n}
              </span>
              <h2 id={s.id} className="font-headline text-3xl md:text-5xl text-heading mb-6">{s.title}</h2>
              {s.status && (
                <p className="mb-5">
                  <span className="font-label uppercase tracking-[0.18em] text-kicker text-on-surface-variant border border-outline-variant rounded-full px-3 py-1">
                    {s.status}
                  </span>
                </p>
              )}
              <p className="font-body text-lg text-on-surface-variant leading-relaxed">{s.body}</p>
              {s.link && (
                <Link
                  to={s.link.to}
                  className="mt-6 text-secondary font-medium hover:underline decoration-secondary/30 underline-offset-8 inline-flex items-center gap-2"
                >
                  {s.link.label}
                  <Icon name="arrow_forward" className="text-sm" />
                </Link>
              )}
            </Reveal>
          ))}
        </ol>
      </section>

      <SectionDivider />

      {/* How I work */}
      <Reveal as="section" className="max-w-3xl mx-auto px-6 md:px-12 mb-12 md:mb-16">
        <h2 id="how-i-work-heading" className="font-headline text-3xl md:text-5xl text-heading mb-10">How I work</h2>
        <dl className="space-y-6 mb-14">
          {PRINCIPLES.map((p) => (
            <div key={p.title}>
              <dt className="font-headline text-xl text-heading mb-1">{p.title}</dt>
              <dd className="text-on-surface-variant leading-relaxed">{p.body}</dd>
            </div>
          ))}
        </dl>
        <ol className="list-decimal pl-5 space-y-4 text-on-surface-variant leading-relaxed marker:text-secondary">
          {METHOD.map((m) => (
            <li key={m.title}>
              <strong className="font-medium text-heading">{m.title}.</strong> {m.body}
            </li>
          ))}
        </ol>
      </Reveal>

      <SectionDivider />

      {/* Closing */}
      <Reveal as="section" className="px-6 md:px-12 max-w-4xl mx-auto text-center">
        <h2 id="looking-for-heading" className="font-headline text-2xl md:text-4xl text-heading leading-snug mb-10">
          I am looking for work where AI has to fit real operations, and where adoption matters as
          much as the model.
        </h2>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
          <Link
            to="/case-studies"
            className="bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary px-8 py-4 rounded-xl font-medium tracking-wide [transition:background-color_500ms_ease,color_500ms_ease] ambient-shadow"
          >
            Read the case studies
          </Link>
          <Link
            to="/cv"
            className="border border-primary/40 text-primary hover:bg-primary hover:text-on-primary hover:border-primary px-8 py-4 rounded-xl font-medium tracking-wide [transition:background-color_500ms_ease,color_500ms_ease,border-color_500ms_ease]"
          >
            View the CV
          </Link>
          <Link
            to="/contact"
            className="text-secondary font-medium tracking-wide hover:underline decoration-secondary/30 underline-offset-8"
          >
            Get in touch
          </Link>
        </div>
      </Reveal>
    </div>
  </SiteLayout>
);

export default Atrium;
