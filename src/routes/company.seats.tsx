import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, UserPlus, Users, Trash2, RotateCcw } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { EmptyState } from "@/components/empty-state";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/company/seats")({
  head: () => ({
    meta: [
      { title: "Recruiter seats — LEAF" },
      { name: "description", content: "Invite recruiters to your LEAF company account and control what each seat can do." },
      { property: "og:title", content: "Recruiter seats — LEAF" },
      { property: "og:description", content: "Invite recruiters and manage permissions for jobs, candidates and payroll." },
    ],
  }),
  component: SeatsPage,
});

type Seat = {
  id: string;
  email: string;
  full_name: string | null;
  title: string | null;
  can_post_jobs: boolean;
  can_manage_candidates: boolean;
  can_manage_payroll: boolean;
  status: "invited" | "active" | "revoked";
  created_at: string;
};

function SeatsPage() {
  const { user } = useAuth();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [title, setTitle] = useState("");
  const [canJobs, setCanJobs] = useState(true);
  const [canCandidates, setCanCandidates] = useState(true);
  const [canPayroll, setCanPayroll] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("recruiter_seats")
      .select("id,email,full_name,title,can_post_jobs,can_manage_candidates,can_manage_payroll,status,created_at")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setSeats((data ?? []) as Seat[]);
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const invite = async () => {
    if (!user?.id) return;
    if (!email.trim()) { toast.error("Enter the recruiter's email."); return; }
    setBusy("invite");
    const { error } = await supabase.from("recruiter_seats").insert({
      company_id: user.id,
      email: email.trim().toLowerCase(),
      full_name: fullName.trim() || null,
      title: title.trim() || null,
      can_post_jobs: canJobs,
      can_manage_candidates: canCandidates,
      can_manage_payroll: canPayroll,
      status: "invited",
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Seat invited. Ask them to sign up with this email.");
      setEmail(""); setFullName(""); setTitle("");
      await load();
    }
    setBusy(null);
  };

  const setStatus = async (seat: Seat, status: Seat["status"]) => {
    setBusy(seat.id);
    const { error } = await supabase.from("recruiter_seats").update({ status }).eq("id", seat.id);
    if (error) toast.error(error.message);
    else { toast.success(`Seat ${status}`); await load(); }
    setBusy(null);
  };

  const togglePerm = async (
    seat: Seat,
    key: "can_post_jobs" | "can_manage_candidates" | "can_manage_payroll",
    value: boolean,
  ) => {
    setBusy(seat.id);
    const patch =
      key === "can_post_jobs"
        ? { can_post_jobs: value }
        : key === "can_manage_candidates"
          ? { can_manage_candidates: value }
          : { can_manage_payroll: value };
    const { error } = await supabase.from("recruiter_seats").update(patch).eq("id", seat.id);
    if (error) toast.error(error.message);
    else await load();
    setBusy(null);
  };


  return (
    <DashboardLayout
      role="company"
      title="Recruiter seats"
      description="Invite your hiring team and control what each recruiter can access."
    >
      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="font-display text-lg">Invite a recruiter</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <Label htmlFor="seat-email">Work email</Label>
            <Input id="seat-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="recruiter@company.com" className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="seat-name">Full name</Label>
            <Input id="seat-name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Optional" className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="seat-title">Job title</Label>
            <Input id="seat-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Talent Partner" className="mt-1.5" />
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm">
            Post &amp; manage jobs
            <Switch checked={canJobs} onCheckedChange={setCanJobs} />
          </label>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm">
            Manage candidates
            <Switch checked={canCandidates} onCheckedChange={setCanCandidates} />
          </label>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm">
            Manage payroll
            <Switch checked={canPayroll} onCheckedChange={setCanPayroll} />
          </label>
        </div>
        <Button variant="hero" className="mt-5" disabled={busy === "invite"} onClick={invite}>
          {busy === "invite" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <UserPlus className="mr-1.5 h-4 w-4" />}
          Send invite
        </Button>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />Loading seats…
          </div>
        ) : seats.length === 0 ? (
          <EmptyState icon={Users} title="No recruiter seats yet" description="Invite your first recruiter above to collaborate on hiring." />
        ) : (
          <div className="rounded-2xl border border-border bg-card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr>
                  <th className="text-left px-4 py-2 font-medium">Recruiter</th>
                  <th className="text-left px-4 py-2 font-medium">Status</th>
                  <th className="text-left px-4 py-2 font-medium">Jobs</th>
                  <th className="text-left px-4 py-2 font-medium">Candidates</th>
                  <th className="text-left px-4 py-2 font-medium">Payroll</th>
                  <th className="text-right px-4 py-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {seats.map((s) => (
                  <tr key={s.id} className="border-t border-border">
                    <td className="px-4 py-3">
                      <p className="font-medium">{s.full_name || s.email}</p>
                      <p className="text-xs text-muted-foreground">{s.email}{s.title ? ` · ${s.title}` : ""}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={s.status === "active" ? "default" : s.status === "revoked" ? "destructive" : "secondary"}>
                        {s.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Switch checked={s.can_post_jobs} disabled={busy === s.id} onCheckedChange={(v) => void togglePerm(s, "can_post_jobs", v)} />
                    </td>
                    <td className="px-4 py-3">
                      <Switch checked={s.can_manage_candidates} disabled={busy === s.id} onCheckedChange={(v) => void togglePerm(s, "can_manage_candidates", v)} />
                    </td>
                    <td className="px-4 py-3">
                      <Switch checked={s.can_manage_payroll} disabled={busy === s.id} onCheckedChange={(v) => void togglePerm(s, "can_manage_payroll", v)} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {s.status === "revoked" ? (
                        <Button size="sm" variant="outline" disabled={busy === s.id} onClick={() => void setStatus(s, "invited")}>
                          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />Reinstate
                        </Button>
                      ) : (
                        <div className="inline-flex gap-2">
                          {s.status === "invited" && (
                            <Button size="sm" variant="outline" disabled={busy === s.id} onClick={() => void setStatus(s, "active")}>
                              Activate
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" disabled={busy === s.id} onClick={() => void setStatus(s, "revoked")}>
                            <Trash2 className="mr-1.5 h-3.5 w-3.5" />Revoke
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
