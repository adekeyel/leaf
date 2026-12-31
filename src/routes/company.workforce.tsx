import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DashboardLayout, StatCard } from "@/components/dashboard-layout";
import { Building2, Globe2, Users, Wallet, Loader2, PlusCircle } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
  CURRENCIES, EMPLOYEE_STATUSES, EMPLOYMENT_TYPES, PAY_FREQUENCIES,
  fetchDepartments, fetchEmployees, formatMoney, humanize,
  type Department, type Employee, type EmployeeStatus,
} from "@/lib/workforce";

export const Route = createFileRoute("/company/workforce")({
  head: () => ({
    meta: [
      { title: "Workforce Management — LEAF Employer" },
      { name: "description", content: "Manage departments, employees, contracts and compliance across every country from one LEAF workspace." },
      { property: "og:title", content: "Workforce Management — LEAF Employer" },
      { property: "og:description", content: "Departments, employees, contracts and compliance in one global view." },
    ],
  }),
  component: Workforce,
});

const emptyEmployee = {
  full_name: "", email: "", job_title: "", department_id: "none",
  employment_type: "full_time", status: "probation", country: "",
  start_date: new Date().toISOString().slice(0, 10),
  salary_amount: "", currency: "USD", pay_frequency: "monthly",
  staffing_commission_rate: "0",
};

function Workforce() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [deptName, setDeptName] = useState("");
  const [deptOpen, setDeptOpen] = useState(false);
  const [empOpen, setEmpOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...emptyEmployee });

  const companyId = user?.id;

  const load = async (id: string) => {
    const [d, e] = await Promise.all([fetchDepartments(id), fetchEmployees(id)]);
    setDepartments(d);
    setEmployees(e);
    setLoading(false);
  };

  useEffect(() => {
    if (!companyId) return;
    void load(companyId);
  }, [companyId]);

  const stats = useMemo(() => {
    const countries = new Set(employees.map((e) => e.country).filter(Boolean));
    const active = employees.filter((e) => e.status === "active" || e.status === "probation").length;
    const currencies = new Set(employees.map((e) => e.currency));
    return { total: employees.length, active, countries: countries.size, currencies: currencies.size };
  }, [employees]);

  const addDepartment = async () => {
    if (!companyId || !deptName.trim()) return;
    setSaving(true);
    const { error } = await supabase.from("departments").insert({ company_id: companyId, name: deptName.trim() });
    setSaving(false);
    if (error) return toast.error(error.message);
    setDeptName("");
    setDeptOpen(false);
    toast.success("Department created");
    void load(companyId);
  };

  const addEmployee = async () => {
    if (!companyId) return;
    if (!form.full_name.trim() || !form.job_title.trim()) {
      return toast.error("Full name and job title are required");
    }
    setSaving(true);
    const { error } = await supabase.from("employees").insert({
      company_id: companyId,
      full_name: form.full_name.trim(),
      email: form.email.trim() || null,
      job_title: form.job_title.trim(),
      department_id: form.department_id === "none" ? null : form.department_id,
      employment_type: form.employment_type as Employee["employment_type"],
      status: form.status as EmployeeStatus,
      country: form.country.trim() || null,
      start_date: form.start_date,
      salary_amount: form.salary_amount ? Number(form.salary_amount) : null,
      currency: form.currency,
      pay_frequency: form.pay_frequency as Employee["pay_frequency"],
      staffing_commission_rate: Number(form.staffing_commission_rate || 0),
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    setForm({ ...emptyEmployee });
    setEmpOpen(false);
    toast.success("Employee onboarded");
    void load(companyId);
  };

  const updateStatus = async (id: string, status: EmployeeStatus) => {
    const { error } = await supabase.from("employees").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
  };

  return (
    <DashboardLayout
      role="company"
      title="Workforce"
      description="Your global team, contracts and compliance in one view."
      actions={
        <div className="flex gap-2">
          <Dialog open={deptOpen} onOpenChange={setDeptOpen}>
            <DialogTrigger asChild><Button variant="outline">New department</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New department</DialogTitle></DialogHeader>
              <div className="space-y-2">
                <Label htmlFor="dept">Department name</Label>
                <Input id="dept" value={deptName} onChange={(e) => setDeptName(e.target.value)} placeholder="Engineering" />
              </div>
              <DialogFooter>
                <Button variant="hero" onClick={addDepartment} disabled={saving}>Create</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={empOpen} onOpenChange={setEmpOpen}>
            <DialogTrigger asChild>
              <Button variant="hero"><PlusCircle className="mr-1.5 h-4 w-4" />Add employee</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Onboard employee</DialogTitle></DialogHeader>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Full name"><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
                <Field label="Work email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
                <Field label="Job title"><Input value={form.job_title} onChange={(e) => setForm({ ...form, job_title: e.target.value })} /></Field>
                <Field label="Department">
                  <Select value={form.department_id} onValueChange={(v) => setForm({ ...form, department_id: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Unassigned</SelectItem>
                      {departments.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Employment type">
                  <Select value={form.employment_type} onValueChange={(v) => setForm({ ...form, employment_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {EMPLOYMENT_TYPES.map((t) => <SelectItem key={t} value={t}>{humanize(t)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Status">
                  <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {EMPLOYEE_STATUSES.map((t) => <SelectItem key={t} value={t}>{humanize(t)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Country"><Input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder="Nigeria" /></Field>
                <Field label="Start date"><Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></Field>
                <Field label="Salary amount"><Input type="number" min="0" value={form.salary_amount} onChange={(e) => setForm({ ...form, salary_amount: e.target.value })} /></Field>
                <Field label="Currency">
                  <Select value={form.currency} onValueChange={(v) => setForm({ ...form, currency: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label="Pay frequency">
                  <Select value={form.pay_frequency} onValueChange={(v) => setForm({ ...form, pay_frequency: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{PAY_FREQUENCIES.map((f) => <SelectItem key={f} value={f}>{humanize(f)}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label="LEAF staffing commission (%)">
                  <Input type="number" min="0" max="100" value={form.staffing_commission_rate} onChange={(e) => setForm({ ...form, staffing_commission_rate: e.target.value })} />
                </Field>
              </div>
              <DialogFooter>
                <Button variant="hero" onClick={addEmployee} disabled={saving}>
                  {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}Onboard
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      }
    >
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total employees" value={String(stats.total)} icon={Users} />
        <StatCard label="Active / probation" value={String(stats.active)} icon={Building2} />
        <StatCard label="Countries" value={String(stats.countries)} icon={Globe2} />
        <StatCard label="Payroll currencies" value={String(stats.currencies)} icon={Wallet} />
      </div>

      {departments.length > 0 && (
        <div className="mt-8 flex flex-wrap gap-2">
          {departments.map((d) => (
            <Badge key={d.id} variant="secondary">
              {d.name} · {employees.filter((e) => e.department_id === d.id).length}
            </Badge>
          ))}
        </div>
      )}

      <div className="mt-8">
        {loading ? (
          <div className="p-8 text-center"><Loader2 className="h-4 w-4 animate-spin mx-auto text-muted-foreground" /></div>
        ) : employees.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No employees added yet"
            description="Onboard your first hire and LEAF will manage their contract, compliance and payroll — globally."
            action={<Button variant="hero" onClick={() => setEmpOpen(true)}>Add employee</Button>}
          />
        ) : (
          <div className="rounded-2xl border border-border bg-card overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Pay</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell>
                      <p className="font-medium">{e.full_name}</p>
                      <p className="text-xs text-muted-foreground">{e.email ?? "—"}</p>
                    </TableCell>
                    <TableCell>
                      <p>{e.job_title}</p>
                      <p className="text-xs text-muted-foreground">
                        {departments.find((d) => d.id === e.department_id)?.name ?? "Unassigned"}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm">{humanize(e.employment_type)}</TableCell>
                    <TableCell className="text-sm">{e.country ?? "—"}</TableCell>
                    <TableCell className="text-sm">
                      {formatMoney(e.salary_amount, e.currency)}
                      <span className="text-muted-foreground"> / {humanize(e.pay_frequency)}</span>
                    </TableCell>
                    <TableCell>
                      <Select value={e.status} onValueChange={(v) => void updateStatus(e.id, v as EmployeeStatus)}>
                        <SelectTrigger className="h-8 w-[140px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {EMPLOYEE_STATUSES.map((s) => <SelectItem key={s} value={s}>{humanize(s)}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
