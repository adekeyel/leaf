import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { GitBranch, Loader2, ChevronRight, X } from "lucide-react";
import { ApplicantActions } from "@/components/applicant-actions";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import {
  APPLICATION_STAGES,
  STAGE_LABELS,
  fetchEmployerApplications,
  nextStage,
  setApplicationStage,
  type ApplicationStage,
  type PipelineApplication,
} from "@/lib/pipeline";

export const Route = createFileRoute("/company/pipeline")({
  head: () => ({
    meta: [
      { title: "Hiring pipeline — LEAF Employer" },
      { name: "description", content: "Track every applicant from applied to hired across your open roles." },
      { property: "og:title", content: "Hiring pipeline — LEAF Employer" },
      { property: "og:description", content: "Track every applicant from applied to hired across your open roles." },
    ],
  }),
  component: Pipeline,
});

function Pipeline() {
  const { user } = useAuth();
  const [apps, setApps] = useState<PipelineApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    fetchEmployerApplications(user.id)
      .then((rows) => !cancelled && setApps(rows))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load pipeline"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const grouped = useMemo(() => {
    const map = new Map<ApplicationStage, PipelineApplication[]>();
    for (const s of APPLICATION_STAGES) map.set(s, []);
    for (const a of apps) map.get(a.status)!.push(a);
    return map;
  }, [apps]);

  const move = async (app: PipelineApplication, stage: ApplicationStage) => {
    setBusy(app.id);
    try {
      await setApplicationStage(app.id, stage);
      setApps((prev) => prev.map((a) => (a.id === app.id ? { ...a, status: stage } : a)));
      toast.success(`${app.candidate_name} → ${STAGE_LABELS[stage]}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update stage");
    } finally {
      setBusy(null);
    }
  };

  return (
    <DashboardLayout
      role="company"
      title="Hiring pipeline"
      description="Advance candidates stage by stage — AI keeps signals up to date."
    >
      {loading ? (
        <div className="p-8 text-center text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin mx-auto" /></div>
      ) : apps.length === 0 ? (
        <EmptyState
          icon={GitBranch}
          title="Your pipeline is empty"
          description="Post a job to start receiving applicants — LEAF AI will surface the best matches automatically."
          action={<Button asChild variant="hero"><Link to="/company/jobs/new">Post a job</Link></Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4">
          {APPLICATION_STAGES.map((stage) => {
            const items = grouped.get(stage) ?? [];
            return (
              <div key={stage} className="rounded-2xl border border-border bg-muted/40 p-3">
                <div className="flex items-center justify-between px-2 py-1">
                  <h2 className="font-display font-semibold text-sm">{STAGE_LABELS[stage]}</h2>
                  <Badge variant="secondary">{items.length}</Badge>
                </div>
                <div className="mt-3 space-y-2">
                  {items.length === 0 ? (
                    <div className="min-h-[120px] rounded-xl border border-dashed border-border grid place-items-center text-xs text-muted-foreground p-4 text-center">
                      No candidates
                    </div>
                  ) : (
                    items.map((a) => {
                      const forward = nextStage(a.status);
                      return (
                        <div key={a.id} className="rounded-xl border border-border bg-card p-3">
                          <p className="text-sm font-medium truncate">{a.candidate_name}</p>
                          {a.priority && <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">Priority</span>}
                          <p className="text-xs text-muted-foreground truncate">{a.candidate_headline ?? a.job_title}</p>
                          <p className="mt-1 text-xs text-muted-foreground truncate">{a.job_title}</p>
                          <div className="mt-2 flex flex-wrap gap-1">
                            <ApplicantActions applicantId={a.applicant_id} jobId={a.job_id} />
                          </div>
                          <div className="mt-2 flex items-center gap-1">
                            {forward && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-xs"
                                disabled={busy === a.id}
                                onClick={() => void move(a, forward)}
                              >
                                {STAGE_LABELS[forward]}<ChevronRight className="ml-1 h-3 w-3" />
                              </Button>
                            )}
                            {a.status !== "rejected" && (
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                aria-label="Reject candidate"
                                disabled={busy === a.id}
                                onClick={() => void move(a, "rejected")}
                              >
                                <X className="h-3.5 w-3.5 text-destructive" />
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
