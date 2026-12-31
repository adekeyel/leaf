import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CareerOpenings } from "@/components/career-openings";
import { Button } from "@/components/ui/button";
import { db, fetchPlans, naira, type Plan } from "@/lib/plans";

/** Live content that can be placed in a built page. */
export function Widget({ name }: { name?: string }) {
  if (name === "openings") return <CareerOpenings />;
  if (name === "search") return (
    <form action="/jobs" method="get" className="mt-6 flex max-w-3xl flex-col gap-2 rounded-2xl border border-border bg-card p-2 md:flex-row">
      <input name="q" aria-label="Job title or skill" placeholder="Job title, skill or company" className="h-11 flex-1 bg-transparent px-3 outline-none" />
      <input name="location" aria-label="Location" placeholder="City, country or Remote" className="h-11 flex-1 bg-transparent px-3 outline-none" />
      <Button variant="hero" type="submit">Search jobs</Button>
    </form>
  );
  if (name === "latest-jobs") return <LatestJobs />;
  if (name === "plans") return <PlanList />;
  return null;
}

function LatestJobs() {
  const [jobs, setJobs] = useState<Array<Record<string, string>>>([]);
  useEffect(() => {
    void db.from("jobs").select("id,title,company,location").eq("status", "published").order("created_at", { ascending: false }).limit(6)
      .then(({ data }: any) => setJobs(data ?? []));
  }, []);
  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      {jobs.map((j) => (
        <Link key={j.id} to="/jobs/$jobId" params={{ jobId: j.id }} className="rounded-xl border border-border bg-card p-5 hover:border-primary">
          <span className="block font-semibold">{j.title}</span>
          <span className="text-sm text-muted-foreground">{[j.company, j.location].filter(Boolean).join(" · ")}</span>
        </Link>
      ))}
    </div>
  );
}

function PlanList() {
  const [plans, setPlans] = useState<Plan[]>([]);
  useEffect(() => { void fetchPlans().then((all) => setPlans(all.filter((p) => p.active))).catch(() => {}); }, []);
  return (
    <>
      {(["talent", "company"] as const).map((who) => (
        <div key={who} className="mt-8">
          <h3 className="text-xl">{who === "talent" ? "For job seekers" : "For companies"}</h3>
          <div className="mt-3 grid gap-4 md:grid-cols-3">
            {plans.filter((p) => p.audience === who).map((p) => (
              <div key={p.id} className="flex flex-col rounded-2xl border border-border bg-card p-6">
                <h4 className="text-lg">{p.name}</h4>
                <p className="text-3xl font-display">{p.tier === "free" ? "₦0" : p.price_ngn ? naira(p.price_ngn) : "Custom"}</p>
                <ul className="my-4 flex-1 space-y-1 text-sm">{p.features.map((f) => <li key={f}>✓ {f}</li>)}</ul>
                <Button asChild variant="outline"><a href={p.tier === "free" ? "/signup" : p.price_ngn ? "/upgrade" : "/contact"}>{p.tier === "free" ? "Get started" : p.price_ngn ? "Choose plan" : "Contact sales"}</a></Button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
