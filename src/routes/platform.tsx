import { loadPage } from "@/lib/blocks";
import { AddedSections } from "@/components/added-sections";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Briefcase, Users, Wallet, ShieldCheck, BarChart3, Brain,
  Building2, CalendarDays, FileText, GitBranch, Clock, Award,
  ArrowRight, Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageHero } from "@/components/site-layout";

export const Route = createFileRoute("/platform")({
  head: () => ({
    meta: [
      { title: "Platform — LEAF" },
      { name: "description", content: "One unified platform for recruitment, workforce, payroll, security and analytics — every step of the employment lifecycle." },
      { property: "og:title", content: "Platform — LEAF" },
      { property: "og:description", content: "Recruitment, workforce, payroll and analytics in one AI-native HCM platform." },
    ],
  }),
  loader: () => loadPage("platform"),
  component: Page,
});

const modules = [
  { icon: Briefcase, title: "Recruitment", desc: "Job posting, AI distribution, candidate ranking, interview scheduling, offers and e-sign.", points: ["Unlimited job posts", "AI shortlisting", "Interview scheduling", "Offer letters"] },
  { icon: Users, title: "Workforce", desc: "Departments, branches, teams, job titles, contracts and the full employee lifecycle.", points: ["Org structure", "Contracts & probation", "Transfers & promotions", "Disciplinary records"] },
  { icon: Wallet, title: "Payroll", desc: "Run multi-currency payroll across monthly, weekly, hourly, contract and freelance models.", points: ["Tax & deductions", "Bonuses & loans", "Overtime & commission", "Payslips & history"] },
  { icon: CalendarDays, title: "Attendance & Leave", desc: "Track attendance, manage leave requests and run approval workflows that fit your policy.", points: ["Leave policies", "Approval flows", "Shift tracking", "Calendar sync"] },
  { icon: Award, title: "Performance", desc: "Reviews, goals, performance cycles and exit interviews — all auditable.", points: ["Review cycles", "OKRs & goals", "Feedback", "Exit interviews"] },
  { icon: GitBranch, title: "Onboarding", desc: "Structured onboarding journeys with documents, training and checklists.", points: ["Document collection", "Training tracks", "Checklists", "Welcome flows"] },
  { icon: ShieldCheck, title: "Trust & Security", desc: "RBAC, immutable audit logs, identity verification and fraud detection by default.", points: ["JWT + refresh", "RBAC permissions", "Audit logs", "Risk scoring"] },
  { icon: BarChart3, title: "Analytics", desc: "Hiring funnels, retention metrics, payroll reports and AI-powered forecasts.", points: ["Hiring funnel", "Retention", "Payroll reports", "Forecasting"] },
  { icon: Brain, title: "AI Suite", desc: "12 AI modules embedded throughout the platform — from matching to coaching.", points: ["AI matching", "AI CV & cover letters", "Interview simulator", "Salary insights"] },
];

const lifecycle = [
  { icon: FileText, title: "Source", desc: "AI distributes jobs to the right candidates." },
  { icon: Users, title: "Screen", desc: "AI ranks applicants by fit and skills." },
  { icon: Clock, title: "Interview", desc: "Schedule, conduct and score interviews." },
  { icon: Briefcase, title: "Hire", desc: "Offer letters, e-sign and onboarding." },
  { icon: Building2, title: "Manage", desc: "Workforce, attendance, leave and performance." },
  { icon: Wallet, title: "Pay", desc: "Global payroll across any model or currency." },
];

function PlatformPage() {
  return (
    <SiteLayout>
      <PageHero
        eyebrow="The Platform"
        title={<>One platform for the entire <span className="text-gradient-leaf">employment lifecycle.</span></>}
        description="LEAF replaces fragmented ATS, HRIS and payroll tools with a single AI-native system — from the first job post to the final exit interview."
      >
        <Button asChild variant="hero" size="lg"><Link to="/signup">Start free <ArrowRight className="h-4 w-4" /></Link></Button>
        <Button asChild variant="outline" size="lg"><Link to="/contact">Book a demo</Link></Button>
      </PageHero>

      {/* Lifecycle */}
      <section className="container-leaf py-20">
        <p className="text-sm font-medium text-primary">Hire-to-retire</p>
        <h2 className="mt-3 text-3xl md:text-4xl max-w-2xl">Every stage covered, end to end.</h2>
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-6 gap-4">
          {lifecycle.map((l, i) => (
            <div key={l.title} className="rounded-2xl bg-card border border-border p-5">
              <span className="text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
              <div className="mt-3 h-9 w-9 grid place-items-center rounded-lg bg-leaf-mint text-leaf-deep">
                <l.icon className="h-4 w-4" />
              </div>
              <h3 className="mt-3 text-base">{l.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{l.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Modules */}
      <section className="container-leaf pb-24">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-primary">Modules</p>
          <h2 className="mt-3 text-3xl md:text-4xl">Everything you need — nothing you don't.</h2>
        </div>
        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {modules.map((m) => (
            <div key={m.title} className="rounded-2xl border border-border bg-card p-6">
              <div className="h-11 w-11 grid place-items-center rounded-xl bg-leaf-mint text-leaf-deep">
                <m.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-xl">{m.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{m.desc}</p>
              <ul className="mt-4 space-y-1.5">
                {m.points.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-sm">
                    <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />{p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}

function Page() {
  const built = Route.useLoaderData();
  const original = Route.useSearch() as { original?: unknown };
  return <AddedSections.Provider value={built && !original.original ? built.blocks : []}><PlatformPage /></AddedSections.Provider>;
}
