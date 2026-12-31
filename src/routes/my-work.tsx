import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { usePayrollOn } from "@/components/payroll-feature";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/plans";

export const Route = createFileRoute("/my-work")({ component: MyWork });
type Row = Record<string, any>;

function MyWork() {
  const { user } = useAuth();
  const payrollOn = usePayrollOn();
  const [jobs, setJobs] = useState<Row[] | null>(null);
  const [slips, setSlips] = useState<Row[]>([]);
  const [leave, setLeave] = useState<Row[]>([]);
  const [f, setF] = useState({ employee_id: "", leave_type: "annual", start_date: "", end_date: "", reason: "" });
  const load = async () => {
    const mine = await db.rpc("claim_employee_records");
    if (mine.error) return toast.error(mine.error.message);
    setJobs(mine.data ?? []);
    const [a, b] = await Promise.all([
      db.from("payslips").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }),
      db.from("leave_requests").select("*").eq("requester_id", user!.id).order("created_at", { ascending: false }),
    ]);
    setSlips(a.data ?? []); setLeave(b.data ?? []);
  };
  useEffect(() => { if (user?.id) void load(); }, [user?.id]);

  const request = async (e: React.FormEvent) => {
    e.preventDefault();
    const job = jobs!.find((j) => j.employee_id === f.employee_id) ?? jobs![0];
    if (f.end_date < f.start_date) return toast.error("The end date is before the start date.");
    const { error } = await db.from("leave_requests").insert({ ...f, employee_id: job.employee_id, company_id: job.company_id, requester_id: user!.id, status: "pending" });
    if (error) return toast.error(error.message);
    toast.success("Leave requested."); void load();
  };
  const box = "h-10 rounded-md border border-input bg-background px-3 text-sm";
  const money = (s: Row, v: unknown) => `${s.currency} ${Number(v ?? 0).toLocaleString()}`;
  const card = "rounded-2xl border border-border bg-card p-5";

  return (
    <DashboardLayout role="talent" title="My work" description="Your work records.">
      {jobs?.length === 0 && <p className={card}>No employer has added you yet. Ask them to use the email address you sign in with.</p>}
      {!!jobs?.length && (
        <div className="space-y-6">
          <form onSubmit={request} className={`${card} grid gap-3 sm:grid-cols-2`}>
            <h2 className="text-lg sm:col-span-2">Request leave</h2>
            <select className={box} aria-label="Employer" value={f.employee_id} onChange={(e) => setF({ ...f, employee_id: e.target.value })}>{jobs.map((j) => <option key={j.employee_id} value={j.employee_id}>{j.company}</option>)}</select>
            <select className={`${box} capitalize`} aria-label="Leave type" value={f.leave_type} onChange={(e) => setF({ ...f, leave_type: e.target.value })}>{["annual", "sick", "maternity", "paternity", "unpaid", "other"].map((t) => <option key={t}>{t}</option>)}</select>
            <input type="date" required aria-label="Start date" className={box} value={f.start_date} onChange={(e) => setF({ ...f, start_date: e.target.value })} />
            <input type="date" required aria-label="End date" className={box} value={f.end_date} onChange={(e) => setF({ ...f, end_date: e.target.value })} />
            <input aria-label="Reason" placeholder="Reason" className={`${box} sm:col-span-2`} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
            <Button variant="hero" className="sm:col-span-2">Send request</Button>
          </form>
          <section className={card}>
            <h2 className="text-lg">Leave requests</h2>
            {leave.map((l) => <p key={l.id} className="mt-2 text-sm capitalize">{l.leave_type}: {l.start_date} to {l.end_date} · <b>{l.status}</b></p>)}
            {!leave.length && <p className="mt-2 text-sm text-muted-foreground">None yet.</p>}
          </section>
          {payrollOn && <section className={card}>
            <h2 className="text-lg">Payslips</h2>
            {slips.map((s) => (
              <details key={s.id} className="mt-2 text-sm"><summary className="cursor-pointer">{new Date(s.created_at).toLocaleDateString()} · Net {money(s, s.net_pay)}</summary>
                {["gross_pay", "allowances", "bonus", "overtime", "tax", "deductions", "net_pay"].map((k) => <p key={k} className="flex justify-between capitalize"><span>{k.replace("_", " ")}</span><span>{money(s, s[k])}</span></p>)}
              </details>
            ))}
            {!slips.length && <p className="mt-2 text-sm text-muted-foreground">None yet.</p>}
          </section>}
        </div>
      )}
    </DashboardLayout>
  );
}
