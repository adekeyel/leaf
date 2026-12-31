import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AdminJobs } from "@/components/admin-jobs";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { APPLICATION_STAGES, STAGE_LABELS } from "@/lib/pipeline";
import { db } from "@/lib/plans";
import { getCvSignedUrl } from "@/lib/profile";

export const Route = createFileRoute("/recruiting")({ component: Recruiting });

function Recruiting() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Array<Record<string, any>> | null>(null);
  const [companies, setCompanies] = useState<Array<{ id: string; name: string }>>([]);
  const navigate = useNavigate();
  const message = async (id: string) => {
    const { data, error } = await db.rpc("recruiter_start_conversation", { _application: id });
    if (error) toast.error(error.message);
    else void navigate({ to: "/messages", search: { c: data as string } });
  };
  const load = async () => {
    await db.rpc("claim_recruiter_seats");
    const mine = await db.rpc("recruiter_companies");
    setCompanies(mine.data ?? []);
    const { data, error } = await db.rpc("recruiting_applications");
    if (error) toast.error(error.message);
    setRows(data ?? []);
  };
  useEffect(() => { if (user?.id) void load(); }, [user?.id]);

  const move = async (id: string, stage: string) => {
    const { error } = await db.rpc("recruiter_set_stage", { _application: id, _stage: stage });
    if (error) toast.error(error.message); else void load();
  };
  const view = async (path: string) => {
    const tab = window.open("", "_blank");
    const url = await getCvSignedUrl(path);
    if (url && tab) tab.location.href = url; else { tab?.close(); toast.error("The CV could not be opened."); }
  };

  return (
    <DashboardLayout role="talent" title="Recruiting" description="Applicants for companies that gave you a recruiter seat.">
      {rows?.length === 0 && <p className="rounded-2xl border border-border bg-card p-5">No applicants to show. A company must invite the email address you sign in with.</p>}
      {companies.map((c) => <section key={c.id} className="mb-8"><h2 className="mb-2 text-lg">Jobs at {c.name}</h2><AdminJobs forCompany={c} onChange={() => void load()} /></section>)}
      <div className="space-y-3">
        {rows?.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-5">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{r.sent?.full_name ?? r.sent?.email ?? "Applicant"}</p>
              <p className="text-sm text-muted-foreground">{r.job_title} · {r.company} · {r.sent?.email}</p>
              <p className="text-sm">{r.sent?.headline}</p>
              <p className="text-xs text-muted-foreground">{r.sent?.skills?.join(" · ")}</p>
            </div>
            {r.sent?.path && <Button size="sm" variant="outline" onClick={() => void view(r.sent.path)}>View CV</Button>}
            <Button size="sm" variant="outline" onClick={() => void message(r.id)}>Message</Button>
            <select aria-label="Stage" className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={r.status} onChange={(e) => void move(r.id, e.target.value)}>
              {APPLICATION_STAGES.map((s) => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
            </select>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}
