import { nested } from "@/components/nested";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { DashboardLayout, StatCard } from "@/components/dashboard-layout";
import { Briefcase, Users, GitBranch, TrendingUp, PlusCircle, Upload, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { fetchMyProfile, uploadCac, type ProfileRow } from "@/lib/profile";
import { toast } from "sonner";

export const Route = createFileRoute("/company")({
  head: () => ({ meta: [{ title: "Employer dashboard — LEAF" }] }),
  component: nested(CompanyOverview),
});

function CompanyOverview() {
  const { user } = useAuth();
  const label = user?.company || user?.name || "team";
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [stats, setStats] = useState({ jobs: 0, candidates: 0, pipeline: 0 });
  const [uploading, setUploading] = useState(false);
  const cacRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    const p = await fetchMyProfile();
    setProfile(p);
    if (user?.id) {
      const { data: jobs } = await supabase.from("jobs").select("id,status").eq("employer_id", user.id);
      const jobIds = (jobs ?? []).map((j) => j.id);
      const openJobs = (jobs ?? []).filter((j) => j.status === "published").length;
      let candidates = 0;
      if (jobIds.length) {
        const { count } = await supabase
          .from("applications")
          .select("id", { count: "exact", head: true })
          .in("job_id", jobIds);
        candidates = count ?? 0;
      }
      setStats({ jobs: openJobs, candidates, pipeline: candidates });
    }
  };

  useEffect(() => {
    void load();
  }, [user?.id]);

  const onCacPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      await uploadCac(file);
      toast.success("CAC uploaded — awaiting admin approval.");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const cacStatus = profile?.cac_status ?? "not_submitted";
  const approved = cacStatus === "approved";

  return (
    <DashboardLayout role="company" title={`Welcome, ${label}`} description="Your hiring at a glance.">
      {!approved && (
        <div className="mb-6 rounded-2xl border border-border bg-card p-5">
          <div className="flex items-start gap-3">
            <div className={`grid place-items-center h-10 w-10 rounded-xl ${cacStatus === "rejected" ? "bg-destructive/10 text-destructive" : "bg-amber-100 text-amber-700"}`}>
              {cacStatus === "rejected" ? <AlertTriangle className="h-5 w-5" /> : cacStatus === "pending" ? <Clock className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-display text-lg">
                {cacStatus === "not_submitted" && "Upload your CAC document"}
                {cacStatus === "pending" && "CAC awaiting approval"}
                {cacStatus === "rejected" && "CAC was rejected"}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                {cacStatus === "not_submitted" && "Please upload your Corporate Affairs Commission certificate. You can't publish jobs until it's approved."}
                {cacStatus === "pending" && `We're reviewing "${profile?.cac_filename ?? "your document"}". You'll be notified once approved.`}
                {cacStatus === "rejected" && `Reason: ${profile?.cac_rejection_reason ?? "not specified"}. Please upload a new document.`}
              </p>
              {cacStatus !== "pending" && (
                <>
                  <input ref={cacRef} type="file" accept=".pdf,image/*" className="hidden" onChange={onCacPick} />
                  <Button variant="hero" size="sm" className="mt-3" disabled={uploading} onClick={() => cacRef.current?.click()}>
                    <Upload className="h-3.5 w-3.5 mr-1" />{uploading ? "Uploading…" : "Upload CAC"}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {approved && (
        <div className="mb-6 rounded-xl border border-border bg-card p-3 flex items-center gap-2 text-sm">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          <span>Company verified — you can post jobs.</span>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Open jobs" value={String(stats.jobs)} icon={Briefcase} />
        <StatCard label="Total applicants" value={String(stats.candidates)} icon={Users} />
        <StatCard label="In pipeline" value={String(stats.pipeline)} icon={GitBranch} />
        <StatCard label="Time to hire" value="—" hint="Data will appear here" icon={TrendingUp} />
      </div>

      {stats.jobs === 0 && (
        <div className="mt-8">
          <EmptyState
            icon={Briefcase}
            title="No active roles yet"
            description={approved ? "Publish your first job to start receiving AI-matched candidates." : "Once your CAC is approved you can publish your first role."}
            action={approved ? (
              <Button asChild variant="hero">
                <Link to="/company/jobs/new"><PlusCircle className="mr-1.5 h-4 w-4" />Post a job</Link>
              </Button>
            ) : undefined}
          />
        </div>
      )}
    </DashboardLayout>
  );
}
