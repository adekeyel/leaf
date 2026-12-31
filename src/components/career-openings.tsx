import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { db } from "@/lib/plans";

type Opening = { id: string; title: string; location: string | null; type: string | null };

export function CareerOpenings() {
  const [jobs, setJobs] = useState<Opening[]>([]);
  useEffect(() => {
    void db.from("jobs").select("id,title,location,type").eq("on_careers", true).eq("status", "published")
      .order("created_at", { ascending: false })
      .then(({ data }: { data: Opening[] | null }) => setJobs(data ?? []));
  }, []);
  return (
    <div id="openings" className="scroll-mt-24">
    {jobs.length === 0 && <p className="my-6 text-muted-foreground">There are no openings right now. Please check back soon.</p>}
    {jobs.length > 0 && <ul className="my-6 rounded-2xl border border-border bg-card divide-y divide-border">
      {jobs.map((j) => (
        <li key={j.id}>
          <Link to="/jobs/$jobId" params={{ jobId: j.id }} className="flex flex-wrap items-center justify-between gap-2 p-5 hover:bg-muted/50">
            <span className="font-display text-lg">{j.title}</span>
            <span className="text-sm text-muted-foreground">{[j.location, j.type].filter(Boolean).join(" · ")} · View and apply</span>
          </Link>
        </li>
      ))}
    </ul>}
    </div>
  );
}
