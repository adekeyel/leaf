import { loadPage } from "@/lib/blocks";
import { AddedSections } from "@/components/added-sections";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, ArrowRight, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageHero } from "@/components/site-layout";

export const Route = createFileRoute("/ai")({
  head: () => ({
    meta: [
      { title: "AI Suite — LEAF" },
      { name: "description", content: "Twelve AI modules embedded across recruitment, payroll and workforce management — from matching to fraud detection." },
      { property: "og:title", content: "AI Suite — LEAF" },
      { property: "og:description", content: "AI for matching, CVs, coaching, interviews, analytics and fraud detection." },
    ],
  }),
  loader: () => loadPage("ai"),
  component: Page,
});

const modules = [
  { title: "AI Job Matching", desc: "Match candidates to the right opportunities by skills, intent and trajectory." },
  { title: "AI Candidate Ranking", desc: "Rank applicants instantly with explainable, bias-aware scoring." },
  { title: "AI CV Builder", desc: "Generate a professional CV from a profile in seconds — tailored per role." },
  { title: "AI Cover Letter Generator", desc: "Personalized cover letters that match the job description and tone." },
  { title: "AI Career Coach", desc: "Always-on guidance on roles, salary, skills and next moves." },
  { title: "AI Interview Simulator", desc: "Practice realistic interviews with feedback on content and delivery." },
  { title: "AI Job Description Writer", desc: "Bias-checked, role-accurate job descriptions written in your tone." },
  { title: "AI Resume Optimizer", desc: "Optimize resumes for specific roles, ATS systems and keywords." },
  { title: "AI Skills Gap Analysis", desc: "Pinpoint the exact skills a candidate or team is missing." },
  { title: "AI Salary Recommendation", desc: "Benchmark salaries by role, market and experience in real time." },
  { title: "AI Fraud Detection", desc: "Spot suspicious activity, fake profiles and risky applications." },
  { title: "AI Recruitment Analytics", desc: "Surface what works — and forecast hiring outcomes." },
];

function AIPage() {
  return (
    <SiteLayout>
      <PageHero
        eyebrow="AI Suite"
        title={<>Twelve AI modules. <span className="text-gradient-leaf">One intelligent workforce.</span></>}
        description="From writing job descriptions to coaching candidates, every step of the hire-to-retire journey is augmented by AI."
      >
        <Button asChild variant="hero" size="lg"><Link to="/signup">Try AI free <ArrowRight className="h-4 w-4" /></Link></Button>
        <Button asChild variant="outline" size="lg"><Link to="/pricing">See pricing</Link></Button>
      </PageHero>

      <section className="container-leaf py-20">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {modules.map((m, i) => (
            <div key={m.title} className="group rounded-2xl border border-border bg-card p-6 hover:shadow-lg hover:shadow-primary/5 transition-shadow">
              <div className="flex items-center justify-between">
                <div className="h-10 w-10 grid place-items-center rounded-xl gradient-leaf text-primary-foreground">
                  <Sparkles className="h-4 w-4" />
                </div>
                <span className="text-xs text-muted-foreground">AI · {String(i + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-5 text-xl">{m.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-leaf pb-24">
        <div className="rounded-3xl bg-gradient-to-br from-leaf-deep to-primary text-primary-foreground p-10 md:p-14 grid md:grid-cols-[1fr_auto] items-center gap-8">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-medium"><Brain className="h-4 w-4" /> Responsible AI</p>
            <h2 className="mt-3 text-3xl md:text-4xl">Bias-aware. Explainable. Auditable.</h2>
            <p className="mt-4 text-primary-foreground/80 max-w-xl">Every AI decision in LEAF is logged, explainable and reviewable. You stay in control of every hire.</p>
          </div>
          <Button asChild variant="soft" size="lg"><Link to="/contact">Talk to AI team <ArrowRight className="h-4 w-4" /></Link></Button>
        </div>
      </section>
    </SiteLayout>
  );
}

function Page() {
  const built = Route.useLoaderData();
  const original = Route.useSearch() as { original?: unknown };
  return <AddedSections.Provider value={built && !original.original ? built.blocks : []}><AIPage /></AddedSections.Provider>;
}
