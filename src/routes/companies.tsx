import { useStaffing } from "@/lib/staffing";
import { loadPage } from "@/lib/blocks";
import { AddedSections } from "@/components/added-sections";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, Wallet, Users, BarChart3, ShieldCheck, Brain, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageHero } from "@/components/site-layout";

export const Route = createFileRoute("/companies")({
  head: () => ({
    meta: [
      { title: "For Companies — LEAF" },
      { name: "description", content: "Hire, pay and grow your team anywhere. Unlimited job posts, AI shortlisting, multi-currency payroll and full workforce management." },
      { property: "og:title", content: "For Companies — LEAF" },
      { property: "og:description", content: "Enterprise recruitment and workforce management for global teams." },
    ],
  }),
  loader: () => loadPage("companies"),
  component: Page,
});

const features = [
  { icon: Users, title: "Recruiter teams", desc: "Invite recruiters, assign roles and manage permissions with RBAC." },
  { icon: Brain, title: "AI shortlisting", desc: "Rank applicants by fit and skills with explainable AI." },
  { icon: Wallet, title: "Global payroll", desc: "Run multi-currency payroll across any employment model." },
  { icon: Building2, title: "Org structure", desc: "Departments, branches, teams and job titles — your way." },
  { icon: BarChart3, title: "Workforce analytics", desc: "Funnel, retention, payroll and forecasting dashboards." },
  { icon: ShieldCheck, title: "Compliance", desc: "Audit logs, identity verification and enterprise security." },
];

const staffing = [
  ["01", "Hire through LEAF"],
  ["02", "We onboard & contract the employee"],
  ["03", "You pay LEAF · LEAF pays the employee"],
  ["04", "We manage payroll, performance & lifecycle"],
];

function CompaniesPage() {
  const staffingOn = useStaffing()?.on;
  return (
    <SiteLayout>
      <PageHero
        eyebrow="For Companies & Recruiters"
        title={<>Hire, pay and grow your team — <span className="text-gradient-leaf">anywhere in the world.</span></>}
        description="One platform for recruiters, HR and finance. Replace your ATS, HRIS and payroll stack with LEAF."
      >
        <Button asChild variant="hero" size="lg"><Link to="/signup">Start free trial <ArrowRight className="h-4 w-4" /></Link></Button>
        <Button asChild variant="outline" size="lg"><Link to="/contact">Book a demo</Link></Button>
      </PageHero>

      <section className="container-leaf py-20 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {features.map((f) => (
          <div key={f.title} className="rounded-2xl border border-border bg-card p-6">
            <div className="h-11 w-11 grid place-items-center rounded-xl bg-leaf-mint text-leaf-deep">
              <f.icon className="h-5 w-5" />
            </div>
            <h3 className="mt-5 text-xl">{f.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
          </div>
        ))}
      </section>

      {staffingOn && (
      <section className="container-leaf pb-24">
        <div className="rounded-3xl border border-border bg-gradient-to-br from-cream to-background p-8 md:p-14 grid lg:grid-cols-[1.2fr_1fr] gap-10 items-center">
          <div>
            <p className="text-sm font-medium text-primary">Unique to LEAF</p>
            <h2 className="mt-3 text-4xl">We can also be your staffing partner.</h2>
            <p className="mt-5 text-muted-foreground text-lg max-w-xl">
              Hire through LEAF and we'll run payroll, contracts, attendance and
              compliance for you — at a transparent commission.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="hero"><Link to="/staffing">Request staff <ArrowRight className="h-4 w-4" /></Link></Button>
              <Button asChild variant="outline"><Link to="/pricing">View pricing</Link></Button>
            </div>
          </div>
          <ol className="space-y-4">
            {staffing.map(([n, t]) => (
              <li key={n} className="flex items-start gap-4 rounded-2xl bg-card border border-border p-5">
                <span className="font-display text-2xl text-primary">{n}</span>
                <span className="text-foreground/90">{t}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>
      )}

      <section className="container-leaf pb-24">
        <div className="rounded-3xl gradient-leaf text-primary-foreground p-10 md:p-14 grid md:grid-cols-2 gap-10">
          <div>
            <h2 className="text-3xl md:text-4xl">Built for every team size.</h2>
            <p className="mt-4 text-primary-foreground/85">From startups making their first hire to enterprises managing thousands across continents.</p>
          </div>
          <ul className="grid sm:grid-cols-2 gap-3">
            {["Unlimited job posts", "AI candidate ranking", "Multi-currency payroll", "Departments & branches", "RBAC & audit logs", "Workforce analytics"].map((p) => (
              <li key={p} className="flex items-start gap-2 text-sm"><Check className="h-4 w-4 mt-0.5 shrink-0" />{p}</li>
            ))}
          </ul>
        </div>
      </section>
    </SiteLayout>
  );
}

function Page() {
  const built = Route.useLoaderData();
  const original = Route.useSearch() as { original?: unknown };
  return <AddedSections.Provider value={built && !original.original ? built.blocks : []}><CompaniesPage /></AddedSections.Provider>;
}
