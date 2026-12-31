import { PaymentLists, usePayrollOn } from "@/components/payroll-feature";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DashboardLayout, StatCard } from "@/components/dashboard-layout";
import { Wallet, TrendingUp, Globe2, ShieldCheck, Loader2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import {
  CURRENCIES, fetchEmployees, fetchPayrollRuns, fetchPayslips, formatMoney, humanize,
  monthlyGross, type Employee, type PayrollRun, type PayrollStatus, type Payslip,
} from "@/lib/workforce";

function PayrollGate() {
  const on = usePayrollOn();
  if (on) return <Payroll />;
  return (
    <DashboardLayout role="company" title="Payroll">
      <p className="text-sm text-muted-foreground">{on === null ? "Loading…" : "Payroll is not available at the moment."}</p>
    </DashboardLayout>
  );
}

export const Route = createFileRoute("/company/payroll")({
  head: () => ({
    meta: [
      { title: "Global Payroll — LEAF Employer" },
      { name: "description", content: "Run compliant multi-currency payroll for your global LEAF workforce and track every payslip." },
      { property: "og:title", content: "Global Payroll — LEAF Employer" },
      { property: "og:description", content: "Multi-currency payroll runs, approvals and payslips in one place." },
    ],
  }),
  component: PayrollGate,
});

const TAX_RATE = 0.1;

function Payroll() {
  const { user } = useAuth();
  const companyId = user?.id;
  const [loading, setLoading] = useState(true);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [slips, setSlips] = useState<Record<string, Payslip[]>>({});
  const [form, setForm] = useState({
    period_label: new Date().toLocaleString(undefined, { month: "long", year: "numeric" }),
    pay_date: new Date().toISOString().slice(0, 10),
    currency: "USD",
  });

  const load = async (id: string) => {
    const [e, r] = await Promise.all([fetchEmployees(id), fetchPayrollRuns(id)]);
    setEmployees(e);
    setRuns(r);
    setLoading(false);
  };

  useEffect(() => {
    if (!companyId) return;
    void load(companyId);
  }, [companyId]);

  const eligible = useMemo(
    () => employees.filter((e) => (e.status === "active" || e.status === "probation") && e.currency === form.currency && e.salary_amount),
    [employees, form.currency],
  );

  const stats = useMemo(() => {
    const paid = runs.filter((r) => r.status === "paid");
    const ytd = paid.reduce((s, r) => s + r.total_gross, 0);
    const next = runs.find((r) => r.status !== "paid" && r.status !== "cancelled");
    const currencies = new Set(employees.map((e) => e.currency));
    return {
      ytd,
      ytdCurrency: paid[0]?.currency ?? "USD",
      next: next ? new Date(next.pay_date).toLocaleDateString() : "—",
      currencies: currencies.size,
    };
  }, [runs, employees]);

  const createRun = async () => {
    if (!companyId) return;
    if (eligible.length === 0) return toast.error(`No active ${form.currency} employees with a salary set`);
    setSaving(true);

    const rows = eligible.map((e) => {
      const gross = monthlyGross(e);
      const tax = gross * TAX_RATE;
      const commission = gross * (e.staffing_commission_rate / 100);
      return {
        employee_id: e.id,
        user_id: null as string | null,
        company_id: companyId,
        currency: form.currency,
        gross_pay: round(gross),
        tax: round(tax),
        staffing_commission: round(commission),
        net_pay: round(gross - tax),
      };
    });

    const totalGross = round(rows.reduce((s, r) => s + r.gross_pay, 0));
    const totalNet = round(rows.reduce((s, r) => s + r.net_pay, 0));
    const totalCommission = round(rows.reduce((s, r) => s + r.staffing_commission, 0));

    const { data: run, error } = await supabase
      .from("payroll_runs")
      .insert({
        company_id: companyId,
        period_label: form.period_label,
        pay_date: form.pay_date,
        currency: form.currency,
        status: "pending_approval",
        total_gross: totalGross,
        total_net: totalNet,
        total_commission: totalCommission,
      })
      .select("id")
      .single();

    if (error || !run) {
      setSaving(false);
      return toast.error(error?.message ?? "Could not create payroll run");
    }

    const { error: slipError } = await supabase
      .from("payslips")
      .insert(rows.map((r) => ({ ...r, payroll_run_id: run.id })));
    setSaving(false);
    if (slipError) return toast.error(slipError.message);

    setOpen(false);
    toast.success(`Payroll run created for ${rows.length} employee(s)`);
    void load(companyId);
  };

  const setStatus = async (id: string, status: PayrollStatus) => {
    const { error } = await supabase.from("payroll_runs").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    setRuns((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    toast.success(`Run marked ${humanize(status).toLowerCase()}`);
  };

  const toggle = async (runId: string) => {
    if (expanded === runId) return setExpanded(null);
    setExpanded(runId);
    if (!slips[runId]) {
      const data = await fetchPayslips(runId);
      setSlips((prev) => ({ ...prev, [runId]: data }));
    }
  };

  return (
    <DashboardLayout
      role="company"
      title="Payroll"
      description="Run multi-currency payroll across every entity in minutes."
      actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button variant="hero">Run payroll</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New payroll run</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="period">Period</Label>
                <Input id="period" value={form.period_label} onChange={(e) => setForm({ ...form, period_label: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="paydate">Pay date</Label>
                <Input id="paydate" type="date" value={form.pay_date} onChange={(e) => setForm({ ...form, pay_date: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Currency</Label>
                <Select value={form.currency} onValueChange={(v) => setForm({ ...form, currency: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <p className="text-sm text-muted-foreground">
                {eligible.length} eligible employee(s) · estimated gross{" "}
                {formatMoney(eligible.reduce((s, e) => s + monthlyGross(e), 0), form.currency)}. Tax withheld at {TAX_RATE * 100}% — adjust payslips before marking the run paid.
              </p>
            </div>
            <DialogFooter>
              <Button variant="hero" onClick={createRun} disabled={saving}>
                {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}Create run
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Next run" value={stats.next} hint={`${employees.length} employees`} icon={Wallet} />
        <StatCard label="Paid to date" value={formatMoney(stats.ytd, stats.ytdCurrency)} icon={TrendingUp} />
        <StatCard label="Currencies" value={String(stats.currencies)} icon={Globe2} />
        <StatCard label="Runs pending approval" value={String(runs.filter((r) => r.status === "pending_approval").length)} icon={ShieldCheck} />
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="p-8 text-center"><Loader2 className="h-4 w-4 animate-spin mx-auto text-muted-foreground" /></div>
        ) : runs.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No payroll runs yet"
            description="Once you onboard employees, your scheduled and past payroll runs will appear here."
            action={<Button variant="hero" onClick={() => setOpen(true)}>Run payroll</Button>}
          />
        ) : (
          <ul className="space-y-3">
            {runs.map((r) => (
              <li key={r.id} className="rounded-2xl border border-border bg-card">
                <div className="p-5 flex flex-wrap items-center justify-between gap-3">
                  <button className="text-left min-w-0" onClick={() => void toggle(r.id)}>
                    <p className="font-display text-lg flex items-center gap-2">
                      {r.period_label}
                      <ChevronDown className={`h-4 w-4 transition-transform ${expanded === r.id ? "rotate-180" : ""}`} />
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Pay date {new Date(r.pay_date).toLocaleDateString()} · gross {formatMoney(r.total_gross, r.currency)} · net {formatMoney(r.total_net, r.currency)}
                    </p>
                  </button>
                  <div className="flex items-center gap-2">
                    <Badge variant={r.status === "paid" ? "default" : "secondary"}>{humanize(r.status)}</Badge>
                    {r.status === "pending_approval" && (
                      <Button size="sm" variant="outline" onClick={() => void setStatus(r.id, "approved")}>Approve</Button>
                    )}
                    {r.status === "approved" && (
                      <Button size="sm" variant="hero" onClick={() => void setStatus(r.id, "paid")}>Mark paid</Button>
                    )}
                    {r.status !== "paid" && r.status !== "cancelled" && (
                      <Button size="sm" variant="ghost" onClick={() => void setStatus(r.id, "cancelled")}>Cancel</Button>
                    )}
                  </div>
                </div>
                {expanded === r.id && (
                  <div className="border-t border-border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Employee</TableHead>
                          <TableHead>Gross</TableHead>
                          <TableHead>Tax</TableHead>
                          <TableHead>LEAF commission</TableHead>
                          <TableHead>Net</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(slips[r.id] ?? []).map((s) => (
                          <TableRow key={s.id}>
                            <TableCell>{employees.find((e) => e.id === s.employee_id)?.full_name ?? "—"}</TableCell>
                            <TableCell>{formatMoney(s.gross_pay, s.currency)}</TableCell>
                            <TableCell>{formatMoney(s.tax, s.currency)}</TableCell>
                            <TableCell>{formatMoney(s.staffing_commission, s.currency)}</TableCell>
                            <TableCell className="font-medium">{formatMoney(s.net_pay, s.currency)}</TableCell>
                          </TableRow>
                        ))}
                        {(slips[r.id] ?? []).length === 0 && (
                          <TableRow><TableCell colSpan={5} className="text-muted-foreground">No payslips on this run.</TableCell></TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <PaymentLists runs={runs} />
    </DashboardLayout>
  );
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
