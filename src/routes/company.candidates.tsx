import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { Sparkles, Users, Loader2, CalendarPlus } from "lucide-react";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  APPLICATION_STAGES, STAGE_LABELS, normalizeStage, setApplicationStage,
  type ApplicationStage,
} from "@/lib/pipeline";
import { supabase } from "@/integrations/supabase/client";
import { ApplicantActions } from "@/components/applicant-actions";
import { useAuth } from "@/lib/auth";
import { aiShortlist } from "@/lib/ai.functions";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

type JobLite = { id: string; title: string };
type App = {
  id: string;
  cover_note: string | null;
  applicant_id: string;
  status: ApplicationStage;
  profile: { full_name: string | null; headline: string | null; skills: string[]; subscription_tier: string } | null;
  score?: number;
  summary?: string;
};

export const Route = createFileRoute("/company/candidates")({
  head: () => ({
    meta: [
      { title: "Candidates — LEAF Employer" },
      { name: "description", content: "Review applicants, run AI shortlists and schedule interviews." },
      { property: "og:title", content: "Candidates — LEAF Employer" },
      { property: "og:description", content: "Review applicants, run AI shortlists and schedule interviews." },
    ],
  }),
  component: Candidates,
});

function Candidates() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<JobLite[]>([]);
  const [selectedJob, setSelectedJob] = useState<string>("");
  const [apps, setApps] = useState<App[]>([]);
  const [loading, setLoading] = useState(false);
  const [ranking, setRanking] = useState(false);
  const [stageBusy, setStageBusy] = useState<string | null>(null);
  const [scheduleFor, setScheduleFor] = useState<App | null>(null);
  const [when, setWhen] = useState("");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [scheduling, setScheduling] = useState(false);
  const shortlist = useServerFn(aiShortlist);

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      const { data } = await supabase.from("jobs").select("id,title").eq("employer_id", user.id);
      setJobs((data ?? []) as JobLite[]);
      if (data && data[0]) setSelectedJob(data[0].id);
    })();
  }, [user?.id]);

  useEffect(() => {
    if (!selectedJob) return;
    setLoading(true);
    (async () => {
      const { data } = await supabase
        .from("applications")
        .select("id,cv_snapshot,cover_note,applicant_id,status")
        .eq("job_id", selectedJob);
      const rows = (data ?? []).map((a) => ({
        id: a.id,
        cover_note: a.cover_note,
        applicant_id: a.applicant_id,
        status: normalizeStage(a.status),
        cv_snapshot: (a as { cv_snapshot?: unknown }).cv_snapshot,
        profile: null as App["profile"],
      })) as App[];
      const { data: cards } = await (supabase as any).rpc("contact_cards", { _ids: rows.map((a) => a.applicant_id) });
      rows.forEach((a) => {
        const card = cards?.find((c: any) => c.id === a.applicant_id);
        a.profile = { full_name: card?.full_name ?? null, headline: null, skills: [], subscription_tier: card?.priority ? "enterprise" : "" };
      });
      // Show what was sent with each application, not the applicant's current profile
      rows.forEach((a) => { const s = (a as any).cv_snapshot; if (s && a.profile) a.profile = { ...a.profile, full_name: s.full_name, headline: s.headline, skills: s.skills ?? [] }; });
      // Premium Enterprise applicants come first; otherwise the order is unchanged
      const rank = (a: App) => Number(a.profile?.subscription_tier === "enterprise");
      setApps(rows.sort((a, b) => rank(b) - rank(a)));
      setLoading(false);
    })();
  }, [selectedJob]);

  const runShortlist = async () => {
    if (!selectedJob) return;
    setRanking(true);
    try {
      const res = await shortlist({ data: { jobId: selectedJob } });
      const map = new Map(res.rankings.map((r) => [r.applicationId, r]));
      setApps((prev) =>
        [...prev]
          .map((a) => ({ ...a, score: map.get(a.id)?.score, summary: map.get(a.id)?.summary }))
          .sort((a, b) => (b.score ?? -1) - (a.score ?? -1)),
      );
      toast.success("AI shortlist ready.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Shortlist failed.");
    } finally {
      setRanking(false);
    }
  };

  const changeStage = async (app: App, stage: ApplicationStage) => {
    setStageBusy(app.id);
    try {
      await setApplicationStage(app.id, stage);
      setApps((prev) => prev.map((a) => (a.id === app.id ? { ...a, status: stage } : a)));
      toast.success(`Moved to ${STAGE_LABELS[stage]}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update stage");
    } finally {
      setStageBusy(null);
    }
  };

  const scheduleInterview = async () => {
    if (!scheduleFor || !user?.id || !when) return;
    setScheduling(true);
    const { error } = await supabase.from("interviews").insert({
      employer_id: user.id,
      candidate_id: scheduleFor.applicant_id,
      application_id: scheduleFor.id,
      job_id: selectedJob || null,
      scheduled_at: new Date(when).toISOString(),
      meeting_url: meetingUrl || null,
      notes: notes || null,
    });
    setScheduling(false);
    if (error) return toast.error(error.message);
    if (scheduleFor.status !== "interview") await changeStage(scheduleFor, "interview");
    toast.success("Interview scheduled.");
    setScheduleFor(null);
    setWhen(""); setMeetingUrl(""); setNotes("");
  };

  return (
    <DashboardLayout role="company" title="Candidates" description="Applicants for your open roles.">
      <div className="rounded-2xl border border-border bg-card p-4 md:p-6 flex flex-wrap gap-3 items-center">
        <select value={selectedJob} onChange={(e) => setSelectedJob(e.target.value)} className="text-sm bg-transparent border border-border rounded-lg px-3 py-2 min-w-56">
          <option value="">Select a job…</option>
          {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
        </select>
        <Button variant="hero" disabled={!selectedJob || apps.length === 0 || ranking} onClick={runShortlist}>
          {ranking ? <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" />Ranking…</> : <><Sparkles className="mr-1.5 h-4 w-4" />AI shortlist</>}
        </Button>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin mx-auto" /></div>
        ) : apps.length === 0 ? (
          <EmptyState icon={Users} title="No candidates yet" description={selectedJob ? "This role has no applicants yet." : "Pick a job to see its applicants."} />
        ) : (
          <ul className="grid md:grid-cols-2 gap-4">
            {apps.map((a) => (
              <li key={a.id} className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-lg">{a.profile?.full_name ?? "Anonymous"}</p>
                    {a.profile?.subscription_tier === "enterprise" && <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">Priority</span>}
                    <p className="text-sm text-muted-foreground">{a.profile?.headline ?? "—"}</p>
                  </div>
                  {typeof a.score === "number" && (
                    <span className="inline-flex items-center gap-1 text-primary text-sm font-medium">
                      <Sparkles className="h-3.5 w-3.5" />{a.score}
                    </span>
                  )}
                </div>
                {a.summary && <p className="text-sm mt-2 text-muted-foreground">{a.summary}</p>}
                {a.cover_note && <p className="text-sm mt-2 line-clamp-3">{a.cover_note}</p>}
                {(a.profile?.skills?.length ?? 0) > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {a.profile!.skills.slice(0, 6).map((s) => (
                      <span key={s} className="px-2 py-0.5 rounded-full bg-leaf-mint/40 text-xs text-primary">{s}</span>
                    ))}
                  </div>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Select
                    value={a.status}
                    onValueChange={(v) => void changeStage(a, v as ApplicationStage)}
                    disabled={stageBusy === a.id}
                  >
                    <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {APPLICATION_STAGES.map((s) => (
                        <SelectItem key={s} value={s}>{STAGE_LABELS[s]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm" onClick={() => setScheduleFor(a)}>
                    <CalendarPlus className="mr-1.5 h-4 w-4" />Schedule interview
                  </Button>
                  <ApplicantActions applicantId={a.applicant_id} jobId={selectedJob} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={!!scheduleFor} onOpenChange={(o) => !o && setScheduleFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule interview{scheduleFor?.profile?.full_name ? ` with ${scheduleFor.profile.full_name}` : ""}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="when">Date & time</Label>
              <Input id="when" className="mt-1.5" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="url">Meeting URL</Label>
              <Input id="url" className="mt-1.5" value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} placeholder="https://…" />
            </div>
            <div>
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" className="mt-1.5" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="hero" disabled={!when || scheduling} onClick={() => void scheduleInterview()}>
              {scheduling && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
