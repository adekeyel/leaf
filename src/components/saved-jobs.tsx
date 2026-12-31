import { Link } from "@tanstack/react-router";
import { Bookmark } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export function SaveJobButton({ jobId }: { jobId: string }) {
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!user?.id) return;
    void supabase.from("saved_jobs").select("job_id").eq("user_id", user.id).eq("job_id", jobId).maybeSingle()
      .then(({ data }) => setSaved(Boolean(data)));
  }, [user?.id, jobId]);

  const toggle = async () => {
    if (!user) { toast.error("Sign in to save jobs."); return; }
    const { error } = saved
      ? await supabase.from("saved_jobs").delete().eq("user_id", user.id).eq("job_id", jobId)
      : await supabase.from("saved_jobs").insert({ user_id: user.id, job_id: jobId });
    if (error) toast.error(error.message);
    else { setSaved(!saved); toast.success(saved ? "Removed from saved jobs." : "Job saved."); }
  };

  return (
    <Button variant="outline" size="lg" onClick={() => void toggle()}>
      <Bookmark className={`mr-1.5 h-4 w-4 ${saved ? "fill-current" : ""}`} />{saved ? "Saved" : "Save"}
    </Button>
  );
}

export function SavedJobs() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Array<{ job_id: string; jobs: { title: string; company: string | null } | null }>>([]);
  useEffect(() => {
    if (!user?.id) return;
    void supabase.from("saved_jobs").select("job_id,jobs:job_id(title,company)").eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setRows((data ?? []) as unknown as typeof rows));
  }, [user?.id]);
  if (rows.length === 0) return null;
  return (
    <div className="mt-6 rounded-2xl border border-border bg-card p-5">
      <h2 className="font-display text-lg">Saved jobs</h2>
      <ul className="mt-2 space-y-2 text-sm">
        {rows.map((r) => (
          <li key={r.job_id}>
            <Link to="/jobs/$jobId" params={{ jobId: r.job_id }} className="hover:text-primary">
              {r.jobs?.title ?? "Job no longer available"}{r.jobs?.company ? ` · ${r.jobs.company}` : ""}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
