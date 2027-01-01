import { loadPage } from "@/lib/blocks";
import { AddedSections } from "@/components/added-sections";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MapPin, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/site-layout";
import { Button } from "@/components/ui/button";
import { useContent } from "@/lib/content";
import { db } from "@/lib/plans";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LEAF — Hire smarter. {c.headline_accent}" },
      { name: "description", content: "Enterprise AI recruitment, payroll & workforce management. Connect the right employer with the right employee, globally." },
      { property: "og:title", content: "LEAF — Hire smarter. Work greener." },
      { property: "og:description", content: "LEAF is AI-powered recruitment, payroll and HCM for global teams — a product of 4GO Technology LTD." },
    ],
  }),
  loader: () => loadPage("home"),
  component: Page,
});

type Job = { id: string; title: string; company: string | null; location: string | null; work_mode: string | null; employment_type: string | null; salary: string | null };
const label = (s: string | null) => (s ? s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) : null);
const BROWSE = [
  ["Remote jobs", "mode=remote"], ["Hybrid jobs", "mode=hybrid"], ["On-site jobs", "mode=onsite"], ["Full-time", "type=full_time"],
  ["Part-time", "type=part_time"], ["Contract", "type=contract"], ["Internships", "type=internship"], ["Freelance", "type=freelance"],
];
const STEPS = [
  ["Create your profile", "Upload your CV and we fill in the details for you to check."],
  ["Find the right role", "Search by title, skill or place, and save jobs for later."],
  ["Apply and follow up", "Apply with your profile and track each application."],
];

function Landing() {
  const c = useContent("home");
  const [jobs, setJobs] = useState<Job[] | null>(null);
  useEffect(() => {
    void db.from("jobs").select("id,title,company,location,work_mode,employment_type,salary").eq("status", "published")
      .order("featured", { ascending: false }).order("created_at", { ascending: false }).limit(6)
      .then(({ data }: { data: Job[] | null }) => setJobs(data ?? []));
  }, []);
  const field = "flex flex-1 items-center gap-2 px-3 text-muted-foreground";
  const input = "h-12 w-full bg-transparent text-foreground outline-none";

  return (
    <SiteLayout>
      <section className="bg-foreground text-background">
        <div className="container-leaf py-16 md:py-24">
          <h1 className="max-w-3xl text-4xl md:text-6xl">{c.headline} <span className="opacity-70">{c.headline_accent}</span></h1>
          <p className="mt-4 max-w-2xl opacity-80">{c.intro}</p>
          <form action="/jobs" method="get" className="mt-8 flex max-w-4xl flex-col gap-2 rounded-2xl bg-card p-2 md:flex-row">
            <label className={field}><Search className="h-4 w-4" /><input name="q" aria-label="Job title, skill or company" placeholder="Job title, skill or company" className={input} /></label>
            <label className={field}><MapPin className="h-4 w-4" /><input name="location" aria-label="Location" placeholder="City, country or Remote" className={input} /></label>
            <Button variant="hero" size="lg" type="submit">Search jobs</Button>
          </form>
          <div className="mt-5 flex flex-wrap gap-2">
            {BROWSE.map(([name, query]) => (
              <a key={query} href={`/jobs?${query}`} className="rounded-full border border-background/30 px-4 py-1.5 text-sm hover:bg-background/10">{name}</a>
            ))}
          </div>
        </div>
      </section>

      <section className="container-leaf py-14">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-3xl">Latest jobs</h2>
          <Link to="/jobs" className="text-sm font-medium text-primary">View all jobs</Link>
        </div>
        {jobs?.length === 0 && <p className="mt-6 text-muted-foreground">No jobs have been posted yet.</p>}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {jobs?.map((j) => (
            <Link key={j.id} to="/jobs/$jobId" params={{ jobId: j.id }} className="flex gap-4 rounded-xl border border-border bg-card p-5 hover:border-primary">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-muted font-display text-xl text-primary">{(j.company || j.title).charAt(0).toUpperCase()}</span>
              <span className="min-w-0">
                <span className="block font-semibold">{j.title}</span>
                <span className="block text-sm text-muted-foreground">{[j.company, j.location].filter(Boolean).join(" · ")}</span>
                <span className="mt-2 flex flex-wrap gap-2 text-xs">
                  {[label(j.work_mode), label(j.employment_type), j.salary].filter(Boolean).map((t) => <span key={t} className="rounded-md bg-muted px-2 py-1">{t}</span>)}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-muted/40">
        <ol className="container-leaf grid gap-8 py-12 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title}><span className="font-display text-3xl text-primary">{i + 1}</span><h3 className="mt-2 text-lg">{title}</h3><p className="mt-1 text-sm text-muted-foreground">{text}</p></li>
          ))}
        </ol>
      </section>

      <section className="container-leaf grid gap-4 py-14 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-8">
          <h2 className="text-2xl">{c.talent_heading}</h2>
          <p className="mt-2 text-muted-foreground">{c.talent_text}</p>
          <Button asChild variant="hero" className="mt-6"><Link to="/signup">Create your profile</Link></Button>
        </div>
        <div className="rounded-2xl bg-foreground p-8 text-background">
          <h2 className="text-2xl">{c.companies_heading}</h2>
          <p className="mt-2 opacity-80">{c.companies_text}</p>
          <Button asChild variant="hero" className="mt-6"><Link to="/signup">Post a job</Link></Button>
        </div>
      </section>
    </SiteLayout>
  );
}

function Page() {
  const built = Route.useLoaderData();
  const original = Route.useSearch() as { original?: unknown };
  return <AddedSections.Provider value={built && !original.original ? built.blocks : []}><Landing /></AddedSections.Provider>;
}
