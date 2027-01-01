import { loadPage } from "@/lib/blocks";
import { AddedSections } from "@/components/added-sections";
import { createFileRoute, Link } from "@tanstack/react-router";
import { GraduationCap, FileText, MessageSquare, Sparkles, Briefcase, Compass, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageHero } from "@/components/site-layout";

export const Route = createFileRoute("/talent")({
  head: () => ({
    meta: [
      { title: "For Talent — LEAF" },
      { name: "description", content: "Build an AI CV, practice interviews, get matched to jobs you'll love and manage your entire career — all in one app." },
      { property: "og:title", content: "For Talent — LEAF" },
      { property: "og:description", content: "AI CVs, cover letters, interview practice and smart job matching. Free forever." },
    ],
  }),
  loader: () => loadPage("talent"),
  component: Page,
});

const free = ["Professional profile", "Unlimited applications", "Standard job search", "Application tracking", "Offer management"];
const premium = ["AI CV Builder", "AI Cover Letter Generator", "AI Career Coach", "AI Interview Practice", "AI Job Matching", "AI Resume Optimization"];

const journey = [
  { icon: FileText, title: "Build your profile", desc: "Or let AI build it for you from any document." },
  { icon: Compass, title: "Get matched", desc: "AI finds roles aligned to your skills and goals." },
  { icon: MessageSquare, title: "Practice & apply", desc: "Rehearse interviews and apply with one click." },
  { icon: Briefcase, title: "Get hired", desc: "Manage offers, onboarding and payslips in-app." },
];

function TalentPage() {
  return (
    <SiteLayout>
      <PageHero
        eyebrow="For Job Seekers"
        title={<>Find <span className="text-gradient-leaf">greener pastures.</span> Grow your career.</>}
        description="Unlimited job applications. AI-built CVs and cover letters. Interview practice. Career coaching. All free to start."
      >
        <Button asChild variant="hero" size="lg"><Link to="/signup">Create free profile <ArrowRight className="h-4 w-4" /></Link></Button>
        <Button asChild variant="outline" size="lg"><Link to="/ai">Explore AI</Link></Button>
      </PageHero>

      {/* Journey */}
      <section className="container-leaf py-20">
        <div className="grid md:grid-cols-4 gap-5">
          {journey.map((j, i) => (
            <div key={j.title} className="rounded-2xl border border-border bg-card p-6">
              <span className="text-xs text-muted-foreground">Step {i + 1}</span>
              <div className="mt-3 h-11 w-11 grid place-items-center rounded-xl bg-leaf-mint text-leaf-deep">
                <j.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg">{j.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{j.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Free vs Premium */}
      <section className="container-leaf pb-24 grid md:grid-cols-2 gap-5">
        <div className="rounded-3xl bg-card border border-border p-8 md:p-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-leaf-mint text-leaf-deep px-3 py-1 text-xs font-medium">
            <GraduationCap className="h-3.5 w-3.5" /> Free forever
          </div>
          <h3 className="mt-5 text-2xl md:text-3xl">Everything you need to land a role.</h3>
          <ul className="mt-6 space-y-2.5">
            {free.map((f) => (
              <li key={f} className="flex items-start gap-2 text-sm"><Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />{f}</li>
            ))}
          </ul>
          <Button asChild variant="outline" className="mt-8 w-full"><Link to="/signup">Get started free</Link></Button>
        </div>
        <div className="rounded-3xl gradient-leaf text-primary-foreground p-8 md:p-10 relative overflow-hidden">
          <div className="absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
            <Sparkles className="h-3.5 w-3.5" /> Premium AI
          </div>
          <h3 className="mt-5 text-2xl md:text-3xl">Unlock the full AI Suite.</h3>
          <ul className="mt-6 space-y-2.5">
            {premium.map((p) => (
              <li key={p} className="flex items-start gap-2 text-sm"><Check className="h-4 w-4 mt-0.5 shrink-0" />{p}</li>
            ))}
          </ul>
          <Button asChild variant="soft" className="mt-8 w-full"><Link to="/pricing">See premium plans</Link></Button>
        </div>
      </section>
    </SiteLayout>
  );
}

function Page() {
  const built = Route.useLoaderData();
  const original = Route.useSearch() as { original?: unknown };
  return <AddedSections.Provider value={built && !original.original ? built.blocks : []}><TalentPage /></AddedSections.Provider>;
}
