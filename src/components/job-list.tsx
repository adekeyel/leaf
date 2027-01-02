import { Link } from "@tanstack/react-router";
import type { Listing } from "@/lib/seo";

export function JobList({ heading, jobs }: { heading: string; jobs: Listing[] }) {
  if (jobs.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="text-2xl">{heading}</h2>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {jobs.map((j) => (
          <Link key={j.id} to="/jobs/$jobId" params={{ jobId: j.id }} className="rounded-xl border border-border bg-card p-5 hover:border-primary">
            <span className="block font-semibold">{j.title}</span>
            <span className="text-sm text-muted-foreground">{[j.company, j.location].filter(Boolean).join(" · ")}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
