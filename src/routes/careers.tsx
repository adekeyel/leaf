import { ContactDetails } from "@/components/contact-details";
import { loadPage } from "@/lib/blocks";
import { AddedSections } from "@/components/added-sections";
import { CareerOpenings } from "@/components/career-openings";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Sparkles,
  Rocket,
  GraduationCap,
  Globe2,
  Users,
  ShieldCheck,
  Code2,
  Palette,
  Briefcase,
  BrainCircuit,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageHero } from "@/components/site-layout";

export const Route = createFileRoute("/careers")({
  head: () => ({
    meta: [
      { title: "Careers — LEAF" },
      {
        name: "description",
        content:
          "Build the future of work with LEAF. Explore engineering, product, design, AI and business opportunities at a global AI-native recruitment platform.",
      },
      { property: "og:title", content: "Careers — LEAF" },
      {
        property: "og:description",
        content:
          "Join LEAF and help shape the future of recruitment and workforce management.",
      },
    ],
  }),
  loader: () => loadPage("careers"),
  component: Page,
});

const reasons = [
  {
    icon: Sparkles,
    title: "Meaningful impact",
    body: "Every feature we ship helps individuals advance their careers and helps organizations grow through better talent.",
  },
  {
    icon: Rocket,
    title: "Innovation first",
    body: "We embrace experimentation and use modern tools and AI to build solutions that transform industries.",
  },
  {
    icon: GraduationCap,
    title: "Professional growth",
    body: "Continuous learning, mentorship, and ownership. Team members are empowered to expand their skills.",
  },
  {
    icon: Globe2,
    title: "Flexible work",
    body: "We support flexible and remote arrangements that promote balance and cross-region collaboration.",
  },
  {
    icon: Users,
    title: "Inclusive culture",
    body: "We welcome individuals from different backgrounds, experiences, and perspectives.",
  },
  {
    icon: ShieldCheck,
    title: "Integrity by default",
    body: "Accountability, respect, and excellence guide how we build, hire, and operate every day.",
  },
];

const values = [
  "Integrity and accountability",
  "Innovation and continuous improvement",
  "Respect and inclusion",
  "Customer success",
  "Excellence in execution",
];

const teams = [
  {
    icon: Code2,
    title: "Engineering",
    roles: [
      "Frontend Developers",
      "Backend Developers",
      "Mobile Developers",
      "DevOps Engineers",
      "Quality Assurance Engineers",
      "Security Engineers",
    ],
  },
  {
    icon: Palette,
    title: "Product & Design",
    roles: ["Product Managers", "UI/UX Designers", "Product Researchers"],
  },
  {
    icon: Briefcase,
    title: "Business Operations",
    roles: [
      "Human Resources Specialists",
      "Customer Success Representatives",
      "Marketing Specialists",
      "Business Development Executives",
      "Enterprise Sales Representatives",
    ],
  },
  {
    icon: BrainCircuit,
    title: "Artificial Intelligence",
    roles: ["AI Engineers", "Machine Learning Engineers", "Data Scientists"],
  },
];

function CareersPage() {
  return (
    <SiteLayout>
      <PageHero
        eyebrow="Careers"
        title={
          <>
            Build the future of work <span className="text-gradient-leaf">with us.</span>
          </>
        }
        description="At LEAF we are building a smarter, more inclusive, technology-driven future for recruitment and workforce management. If you are driven by impact and continuous learning, we would love to hear from you."
      >
        <Button asChild variant="hero" size="lg">
          <a href="#openings">Submit your application</a>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link to="/about">About LEAF</Link>
        </Button>
      </PageHero>

      <section className="container-leaf py-20">
        <h2 className="text-3xl md:text-4xl">Why work at LEAF</h2>
        <p className="mt-3 text-muted-foreground max-w-2xl">
          Great companies are built by passionate people solving real-world problems.
        </p>
        <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {reasons.map((r) => (
            <div key={r.title} className="rounded-2xl border border-border bg-card p-6">
              <div className="h-10 w-10 grid place-items-center rounded-xl bg-leaf-mint text-leaf-deep">
                <r.icon className="h-4 w-4" />
              </div>
              <h3 className="mt-4 font-display text-lg">{r.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{r.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-leaf-mint/40 border-y border-border/60">
        <div className="container-leaf py-20 grid lg:grid-cols-[1fr_1.4fr] gap-10">
          <div>
            <h2 className="text-3xl md:text-4xl">Our values</h2>
            <p className="mt-3 text-muted-foreground">
              Five principles guide how we hire, build, and serve our customers.
            </p>
          </div>
          <ul className="grid sm:grid-cols-2 gap-3">
            {values.map((v, i) => (
              <li
                key={v}
                className="rounded-xl bg-background border border-border px-5 py-4 text-sm flex items-start gap-3"
              >
                <span className="h-6 w-6 grid place-items-center rounded-full gradient-leaf text-primary-foreground text-xs">
                  {i + 1}
                </span>
                <span className="font-medium">{v}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-leaf py-20">
        <h2 className="text-3xl md:text-4xl">Current opportunities</h2>
        <CareerOpenings />
        <p className="mt-3 text-muted-foreground max-w-2xl">
          As we continue to grow, roles may become available across the following teams.
        </p>
        <div className="mt-10 grid md:grid-cols-2 gap-6">
          {teams.map((t) => (
            <div key={t.title} className="rounded-2xl border border-border bg-card p-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 grid place-items-center rounded-xl gradient-leaf text-primary-foreground">
                  <t.icon className="h-4 w-4" />
                </div>
                <h3 className="font-display text-xl">{t.title}</h3>
              </div>
              <ul className="mt-5 grid sm:grid-cols-2 gap-2 text-sm text-muted-foreground">
                {t.roles.map((r) => (
                  <li key={r} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="container-leaf pb-20 grid md:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-border bg-card p-8">
          <h3 className="font-display text-2xl">Internship Opportunities</h3>
          <p className="mt-3 text-muted-foreground text-sm">
            LEAF supports internship programs designed to provide practical experience and
            professional development opportunities for students and recent graduates. Interns
            receive mentorship, real-world experience, and opportunities to contribute meaningfully
            to our products and services.
          </p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-8">
          <h3 className="font-display text-2xl">Campus Ambassador Program</h3>
          <p className="mt-3 text-muted-foreground text-sm">
            Our Campus Ambassador Program empowers students to represent LEAF within their
            institutions, promote career opportunities, and help connect fellow students with
            meaningful employment resources.
          </p>
        </div>
      </section>

      <section className="container-leaf pb-24">
        <div className="rounded-3xl gradient-leaf text-primary-foreground p-10 md:p-14">
          <p className="text-xs uppercase tracking-wider opacity-80">Equal opportunity</p>
          <h3 className="mt-3 font-display text-2xl md:text-3xl max-w-3xl">
            LEAF is committed to providing equal employment opportunities to all qualified
            individuals, without discrimination of any kind.
          </h3>
          <p className="mt-4 text-sm opacity-85 max-w-2xl">
            Diversity strengthens innovation and contributes to better outcomes for our employees,
            customers, and communities. Together, we can build the future of work.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary">
              <a href="#openings">Send an application</a>
            </Button>
            <Button asChild size="lg" variant="outline" className="bg-transparent border-white/40 text-primary-foreground hover:bg-white/10 hover:text-primary-foreground">
              <Link to="/contact">Contact us</Link>
            </Button>
          </div>
        </div>
      </section>
      <ContactDetails />
    </SiteLayout>
  );
}

function Page() {
  const built = Route.useLoaderData();
  const original = Route.useSearch() as { original?: unknown };
  return <AddedSections.Provider value={built && !original.original ? built.blocks : []}><CareersPage /></AddedSections.Provider>;
}
