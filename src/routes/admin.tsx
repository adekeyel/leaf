import { AdminBuilder } from "@/components/admin-builder";
import { AdminPageText } from "@/components/admin-page-text";
import { AdminApplicant } from "@/components/admin-applicant";
import { AdminTranslations } from "@/components/admin-translations";
import { AdminReviews } from "@/components/admin-reviews";
import { AdminSections } from "@/components/admin-sections";
import { AdminJobs } from "@/components/admin-jobs";
import { AdminPages } from "@/components/admin-content";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Users, Building2, ShieldCheck, FileCheck, Briefcase, FileText,
  Loader2, ExternalLink, Search, UserX, UserCheck, Crown, Megaphone,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth, useAuth } from "@/lib/auth";
import { AdminShell } from "@/components/admin-shell";
import { AdminOverview } from "@/components/admin-overview";
import { AdminPlans } from "@/components/admin-plans";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import { AdminMessages } from "@/components/admin-messages";
import { getCacSignedUrl } from "@/lib/profile";
import { broadcast, logAudit } from "@/lib/notifications";


export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Super admin — LEAF" }] }),
  component: () => (
    <RequireAuth>
      <AdminGate />
    </RequireAuth>
  ),
});

function AdminGate() {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user?.isSuperAdmin) return <Navigate to="/dashboard" replace />;
  return <AdminDashboard />;
}

type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  account_type: "talent" | "company";
  company_name: string | null;
  cac_status: string;
  cac_document_url: string | null;
  cac_filename: string | null;
  cac_rejection_reason: string | null;
  suspended: boolean;
  subscription_tier: "free" | "pro" | "enterprise";
  created_at: string;
};

type RoleRow = { user_id: string; role: "super_admin" | "admin" | "employer" | "talent" };
type Job = {
  id: string; title: string; company: string | null; location: string | null;
  type: string | null; status: string; employer_id: string; created_at: string;
};
type App = {
  id: string; job_id: string; applicant_id: string; status: string;
  created_at: string;
};
type AuditRow = {
  id: string; actor_id: string | null; action: string; entity: string | null;
  entity_id: string | null; metadata: Record<string, unknown> | null; created_at: string;
};

function AdminDashboard() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [apps, setApps] = useState<App[]>([]);
  const [audits, setAudits] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("overview");
  const [bcTitle, setBcTitle] = useState("");
  const [bcBody, setBcBody] = useState("");
  const [bcLink, setBcLink] = useState("");

  const load = async () => {
    setLoading(true);
    const [p, r, j, a, l] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id,role"),
      supabase.from("jobs").select("id,title,company,location,type,status,employer_id,created_at").order("created_at", { ascending: false }),
      supabase.from("applications").select("*").order("created_at", { ascending: false }),
      supabase.from("audit_logs").select("id,actor_id,action,entity,entity_id,metadata,created_at").order("created_at", { ascending: false }).limit(200),
    ]);
    if (p.error) toast.error(p.error.message);
    setProfiles((p.data ?? []) as Profile[]);
    setRoles((r.data ?? []) as RoleRow[]);
    setJobs((j.data ?? []) as Job[]);
    setApps((a.data ?? []) as App[]);
    setAudits((l.data ?? []) as AuditRow[]);
    setLoading(false);
  };


  useEffect(() => { void load(); }, []);

  const rolesByUser = useMemo(() => {
    const m = new Map<string, Set<string>>();
    roles.forEach((r) => {
      if (!m.has(r.user_id)) m.set(r.user_id, new Set());
      m.get(r.user_id)!.add(r.role);
    });
    return m;
  }, [roles]);

  const setCacStatus = async (id: string, status: "approved" | "rejected", reason?: string) => {
    setBusy(id);
    const { error } = await supabase
      .from("profiles")
      .update({ cac_status: status, cac_rejection_reason: reason ?? null })
      .eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success(`CAC ${status}`); await load(); }
    setBusy(null);
  };

  const toggleSuspend = async (p: Profile) => {
    setBusy(p.id);
    const { error } = await supabase
      .from("profiles").update({ suspended: !p.suspended }).eq("id", p.id);
    if (error) toast.error(error.message);
    else { toast.success(p.suspended ? "Account reactivated" : "Account suspended"); await load(); }
    setBusy(null);
  };

  const setPlan = async (p: Profile, tier: Profile["subscription_tier"]) => {
    setBusy(p.id);
    const { error } = await supabase.from("profiles").update({ subscription_tier: tier }).eq("id", p.id);
    if (error) toast.error(error.message);
    else { toast.success(`Plan set to ${tier}`); await load(); }
    setBusy(null);
  };

  const grantRole = async (userId: string, role: RoleRow["role"]) => {
    setBusy(userId);
    const { error } = await supabase.from("user_roles").insert({ user_id: userId, role });
    if (error && !/duplicate/i.test(error.message)) toast.error(error.message);
    else { toast.success(`Granted ${role}`); await load(); }
    setBusy(null);
  };

  const revokeRole = async (userId: string, role: RoleRow["role"]) => {
    setBusy(userId);
    const { error } = await supabase.from("user_roles")
      .delete().eq("user_id", userId).eq("role", role);
    if (error) toast.error(error.message);
    else { toast.success(`Revoked ${role}`); await load(); }
    setBusy(null);
  };

  const setJobStatus = async (id: string, status: string) => {
    setBusy(id);
    const { error } = await supabase.from("jobs").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success(`Job ${status}`); await load(); }
    setBusy(null);
  };

  const openCac = async (path: string) => {
    const url = await getCacSignedUrl(path);
    if (url) window.open(url, "_blank"); else toast.error("Could not open document.");
  };

  const talent = profiles.filter((r) => r.account_type === "talent");
  const companies = profiles.filter((r) => r.account_type === "company");
  const pendingCac = companies.filter((r) => r.cac_status === "pending");
  const suspended = profiles.filter((r) => r.suspended);
  const publishedJobs = jobs.filter((j) => j.status === "published");

  const filter = <T extends { email?: string; full_name?: string | null; company_name?: string | null; title?: string }>(rows: T[]) => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r) =>
      [r.email, r.full_name, r.company_name, r.title].some((v) => v && v.toLowerCase().includes(s))
    );
  };

  return (
    <AdminShell tab={tab} onTab={setTab} pending={pendingCac.length}>
      {["users", "companies"].includes(tab) && (
        <div className="relative max-w-md mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name, email, company or job…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
      )}
      <Tabs value={tab}>
        <TabsContent value="overview"><AdminOverview profiles={profiles} jobs={jobs} apps={apps} /></TabsContent>
        <TabsContent value="plans"><AdminPlans /></TabsContent>
        {loading && (
          <div className="p-8 text-center text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin mx-auto mb-2" />Loading…
          </div>
        )}

        <TabsContent value="messages" className="mt-4"><AdminMessages /></TabsContent>

        {/* CAC approvals */}
        <TabsContent value="cac" className="mt-4">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            {pendingCac.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                <ShieldCheck className="h-5 w-5 mx-auto mb-2 text-primary" />No pending approvals.
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {pendingCac.map((r) => (
                  <li key={r.id} className="p-4 flex flex-wrap items-center gap-3 justify-between">
                    <div className="min-w-0">
                      <p className="font-medium">{r.company_name || r.full_name || r.email}</p>
                      <p className="text-xs text-muted-foreground">{r.email} · {r.cac_filename ?? "no file"}</p>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      {r.cac_document_url && (
                        <Button variant="outline" size="sm" onClick={() => openCac(r.cac_document_url!)}>
                          <ExternalLink className="h-3.5 w-3.5 mr-1" />View
                        </Button>
                      )}
                      <Button variant="hero" size="sm" disabled={busy === r.id} onClick={() => setCacStatus(r.id, "approved")}>Approve</Button>
                      <Button variant="outline" size="sm" disabled={busy === r.id} onClick={() => {
                        const reason = window.prompt("Reason for rejection?") ?? "";
                        if (reason) void setCacStatus(r.id, "rejected", reason);
                      }}>Reject</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </TabsContent>

        {/* Users */}
        <TabsContent value="users" className="mt-4">
          <UserTable
            rows={filter(profiles)}
            rolesByUser={rolesByUser}
            busy={busy}
            onSuspend={toggleSuspend}
            onGrantRole={grantRole}
            onRevokeRole={revokeRole}
            onSetPlan={setPlan}
          />
        </TabsContent>

        {/* Companies */}
        <TabsContent value="companies" className="mt-4">
          <UserTable
            rows={filter(companies)}
            rolesByUser={rolesByUser}
            busy={busy}
            onSuspend={toggleSuspend}
            onGrantRole={grantRole}
            onRevokeRole={revokeRole}
            onSetPlan={setPlan}
            showCac
          />
        </TabsContent>

        {/* Jobs */}
        <TabsContent value="jobs"><AdminJobs onChange={load} /></TabsContent>
        <TabsContent value="content"><AdminReviews /><AdminSections /><AdminTranslations /></TabsContent>
        <TabsContent value="builder"><AdminBuilder /></TabsContent>
        <TabsContent value="pagetext"><AdminPageText /></TabsContent>
        <TabsContent value="pages"><AdminPages /></TabsContent>

        {/* Applications */}
        <TabsContent value="applications" className="mt-4">
          <div className="rounded-2xl border border-border bg-card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr>
                  <th className="text-left px-4 py-2 font-medium">Applicant</th>
                  <th className="text-left px-4 py-2 font-medium">Job</th>
                  <th className="text-left px-4 py-2 font-medium">Status</th>
                  <th className="text-left px-4 py-2 font-medium">Applied</th>
                  <th className="px-4 py-2"><span className="sr-only">Details</span></th>
                </tr>
              </thead>
              <tbody>
                {apps.map((a) => {
                  const applicant = profiles.find((p) => p.id === a.applicant_id);
                  const job = jobs.find((j) => j.id === a.job_id);
                  return (
                    <tr key={a.id} className="border-t border-border">
                      <td className="px-4 py-2">{applicant?.full_name || applicant?.email || a.applicant_id.slice(0, 8)}</td>
                      <td className="px-4 py-2">{job?.title ?? a.job_id.slice(0, 8)}</td>
                      <td className="px-4 py-2"><Badge variant="secondary">{a.status}</Badge></td>
                      <td className="px-4 py-2 text-muted-foreground">{new Date(a.created_at).toLocaleDateString()}</td>
                      <td className="px-4 py-2 text-right"><AdminApplicant applicantId={a.applicant_id} jobId={a.job_id} sent={(a as { cv_snapshot?: Record<string, any> }).cv_snapshot} coverNote={(a as { cover_note?: string | null }).cover_note} /></td>
                    </tr>
                  );
                })}
                {apps.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No applications yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </TabsContent>

        {/* Audit log */}
        <TabsContent value="audit" className="mt-4">
          <div className="rounded-2xl border border-border bg-card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr>
                  <th className="text-left px-4 py-2 font-medium">When</th>
                  <th className="text-left px-4 py-2 font-medium">Actor</th>
                  <th className="text-left px-4 py-2 font-medium">Action</th>
                  <th className="text-left px-4 py-2 font-medium">Entity</th>
                  <th className="text-left px-4 py-2 font-medium">Details</th>
                </tr>
              </thead>
              <tbody>
                {audits.map((l) => {
                  const actor = profiles.find((p) => p.id === l.actor_id);
                  return (
                    <tr key={l.id} className="border-t border-border align-top">
                      <td className="px-4 py-2 whitespace-nowrap text-muted-foreground">{new Date(l.created_at).toLocaleString()}</td>
                      <td className="px-4 py-2">{actor?.full_name || actor?.email || (l.actor_id ? l.actor_id.slice(0, 8) : "system")}</td>
                      <td className="px-4 py-2"><Badge variant="secondary">{l.action}</Badge></td>
                      <td className="px-4 py-2">{l.entity ?? "—"}{l.entity_id ? ` · ${l.entity_id.slice(0, 8)}` : ""}</td>
                      <td className="px-4 py-2 text-xs text-muted-foreground max-w-[24rem] truncate">
                        {l.metadata && Object.keys(l.metadata).length > 0 ? JSON.stringify(l.metadata) : "—"}
                      </td>
                    </tr>
                  );
                })}
                {audits.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No audit events recorded yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </TabsContent>

        {/* Broadcast */}
        <TabsContent value="broadcast" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-6 max-w-2xl">
            <h2 className="font-display text-lg">Send a platform announcement</h2>
            <p className="mt-1 text-sm text-muted-foreground">Every signed-up user receives this in their notifications feed.</p>
            <div className="mt-4 space-y-3">
              <Input value={bcTitle} onChange={(e) => setBcTitle(e.target.value)} placeholder="Announcement title" />
              <Textarea value={bcBody} onChange={(e) => setBcBody(e.target.value)} rows={5} placeholder="What do you want users to know?" />
              <Input value={bcLink} onChange={(e) => setBcLink(e.target.value)} placeholder="Optional link, e.g. /pricing" />
            </div>
            <Button
              variant="hero"
              className="mt-4"
              disabled={busy === "broadcast" || !bcTitle.trim()}
              onClick={async () => {
                setBusy("broadcast");
                try {
                  await broadcast({ title: bcTitle.trim(), body: bcBody.trim() || undefined, link: bcLink.trim() || undefined });
                  if (user?.id) {
                    await logAudit({ actorId: user.id, action: "broadcast_sent", entity: "notifications", metadata: { title: bcTitle.trim() } });
                  }

                  toast.success("Announcement sent");
                  setBcTitle(""); setBcBody(""); setBcLink("");
                  await load();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "Could not send announcement");
                } finally {
                  setBusy(null);
                }
              }}
            >
              {busy === "broadcast" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Megaphone className="mr-1.5 h-4 w-4" />}
              Send announcement
            </Button>
          </div>
        </TabsContent>
      </Tabs>

    </AdminShell>
  );
}

function UserTable({
  rows, rolesByUser, busy, onSuspend, onGrantRole, onRevokeRole, onSetPlan, showCac,
}: {
  rows: Profile[];
  rolesByUser: Map<string, Set<string>>;
  busy: string | null;
  onSuspend: (p: Profile) => void;
  onGrantRole: (userId: string, role: RoleRow["role"]) => void;
  onRevokeRole: (userId: string, role: RoleRow["role"]) => void;
  onSetPlan: (p: Profile, tier: Profile["subscription_tier"]) => void;
  showCac?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-muted/40">
          <tr>
            <th className="text-left px-4 py-2 font-medium">Name</th>
            <th className="text-left px-4 py-2 font-medium">Email</th>
            <th className="text-left px-4 py-2 font-medium">Type</th>
            <th className="text-left px-4 py-2 font-medium">Roles</th>
            <th className="text-left px-4 py-2 font-medium">Plan</th>
            {showCac && <th className="text-left px-4 py-2 font-medium">CAC</th>}
            <th className="text-left px-4 py-2 font-medium">Status</th>
            <th className="text-left px-4 py-2 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const userRoles = rolesByUser.get(r.id) ?? new Set<string>();
            const isAdmin = userRoles.has("admin") || userRoles.has("super_admin");
            return (
              <tr key={r.id} className="border-t border-border">
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2">
                    {userRoles.has("super_admin") && <Crown className="h-3.5 w-3.5 text-primary" />}
                    <span>{r.company_name || r.full_name || "—"}</span>
                  </div>
                </td>
                <td className="px-4 py-2 text-muted-foreground">{r.email}</td>
                <td className="px-4 py-2"><Badge variant="secondary">{r.account_type}</Badge></td>
                <td className="px-4 py-2">
                  <div className="flex flex-wrap gap-1">
                    {[...userRoles].map((role) => (
                      <Badge key={role} variant="outline" className="text-xs">{role}</Badge>
                    ))}
                    {userRoles.size === 0 && <span className="text-xs text-muted-foreground">none</span>}
                  </div>
                </td>
                <td className="px-4 py-2">
                  <Select disabled={busy === r.id} value={r.subscription_tier ?? "free"}
                    onValueChange={(v) => onSetPlan(r, v as Profile["subscription_tier"])}>
                    <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="free">Free</SelectItem>
                      <SelectItem value="pro">Pro</SelectItem>
                      <SelectItem value="enterprise">Enterprise</SelectItem>
                    </SelectContent>
                  </Select>
                </td>
                {showCac && (
                  <td className="px-4 py-2">
                    <Badge variant={r.cac_status === "approved" ? "default" : "outline"}>{r.cac_status}</Badge>
                  </td>
                )}
                <td className="px-4 py-2">
                  {r.suspended
                    ? <Badge variant="destructive">Suspended</Badge>
                    : <Badge variant="outline">Active</Badge>}
                </td>
                <td className="px-4 py-2">
                  <div className="flex flex-wrap gap-1">
                    <Button size="sm" variant="outline" disabled={busy === r.id}
                      onClick={() => onSuspend(r)}>
                      {r.suspended ? <><UserCheck className="h-3.5 w-3.5 mr-1" />Reactivate</> : <><UserX className="h-3.5 w-3.5 mr-1" />Suspend</>}
                    </Button>
                    {isAdmin ? (
                      <Button size="sm" variant="ghost" disabled={busy === r.id}
                        onClick={() => onRevokeRole(r.id, "admin")}>Revoke admin</Button>
                    ) : (
                      <Button size="sm" variant="ghost" disabled={busy === r.id}
                        onClick={() => onGrantRole(r.id, "admin")}>Make admin</Button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && <tr><td colSpan={showCac ? 8 : 7} className="px-4 py-8 text-center text-muted-foreground">No matches.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
