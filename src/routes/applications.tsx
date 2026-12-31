import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SavedJobs } from "@/components/saved-jobs";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/applications")({
  head: () => ({
    meta: [
      { title: "My applications — LEAF" },
      { name: "description", content: "Track the status of every role you have applied to on LEAF." },
      { property: "og:title", content: "My applications — LEAF" },
      { property: "og:description", content: "Track the status of every role you have applied to on LEAF." },
    ],
  }),
  component: ApplicationsPage,
});

type AppRow = {
  id: string;
  status: string;
  created_at: string;
  cover_note: string | null;
  job_id: string;
  jobs: { title: string; company: string | null; location: string | null } | null;
};

const STATUS_LABEL: Record<string, string> = {
  applied: "Applied",
  screening: "Screening",
  interview: "Interview",
  offer: "Offer",
  hired: "Hired",
  rejected: "Not selected",
};

function ApplicationsPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<AppRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!user?.id) return;
      const { data } = await supabase
        .from("applications")
        .select("id,status,created_at,cover_note,job_id,jobs:job_id(title,company,location)")
        .eq("applicant_id", user.id)
        .order("created_at", { ascending: false });
      setRows((data ?? []) as unknown as AppRow[]);
      setLoading(false);
    };
    void load();
  }, [user?.id]);

  return (
    <DashboardLayout role="talent" title="My applications" description="Track every role you've applied to in one place.">
      {loading ? (
        <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">Loading applications…</div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No applications yet"
          description="Once you apply to a role, you'll see its status, next steps and interview stages here."
          action={<Button asChild variant="hero"><Link to="/jobs">Browse jobs</Link></Button>}
        />
      ) : (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <ul className="divide-y divide-border">
            {rows.map((r) => (
              <li key={r.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <Link to="/jobs/$jobId" params={{ jobId: r.job_id }} className="font-medium hover:text-primary">
                    {r.jobs?.title ?? "Role"}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {[r.jobs?.company, r.jobs?.location].filter(Boolean).join(" • ") || "—"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Applied {new Date(r.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  {STATUS_LABEL[r.status] ?? r.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <SavedJobs />
    </DashboardLayout>
  );
}
