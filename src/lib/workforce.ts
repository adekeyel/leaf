import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type EmploymentType = Database["public"]["Enums"]["employment_type"];
export type PayFrequency = Database["public"]["Enums"]["pay_frequency"];
export type EmployeeStatus = Database["public"]["Enums"]["employee_status"];
export type PayrollStatus = Database["public"]["Enums"]["payroll_status"];

export type Department = { id: string; name: string; description: string | null };

export type Employee = {
  id: string;
  full_name: string;
  email: string | null;
  job_title: string;
  department_id: string | null;
  employment_type: EmploymentType;
  status: EmployeeStatus;
  country: string | null;
  start_date: string;
  salary_amount: number | null;
  currency: string;
  pay_frequency: PayFrequency;
  staffing_commission_rate: number;
};

export type PayrollRun = {
  id: string;
  period_label: string;
  pay_date: string;
  pay_frequency: PayFrequency;
  currency: string;
  status: PayrollStatus;
  total_gross: number;
  total_net: number;
  total_commission: number;
};

export type Payslip = {
  id: string;
  employee_id: string;
  currency: string;
  gross_pay: number;
  tax: number;
  deductions: number;
  staffing_commission: number;
  net_pay: number;
};

export const EMPLOYMENT_TYPES: EmploymentType[] = [
  "full_time", "part_time", "contract", "freelance", "internship",
  "apprenticeship", "temporary", "seasonal", "gig", "volunteer",
];

export const PAY_FREQUENCIES: PayFrequency[] = [
  "hourly", "daily", "weekly", "bi_weekly", "monthly", "contract",
];

export const EMPLOYEE_STATUSES: EmployeeStatus[] = [
  "probation", "active", "on_leave", "suspended", "resigned", "terminated",
];

export const CURRENCIES = ["USD", "EUR", "GBP", "NGN", "KES", "ZAR", "GHS", "CAD", "AED", "INR"];

export function humanize(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatMoney(amount: number | null | undefined, currency: string): string {
  if (amount === null || amount === undefined) return "—";
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

/** Monthly-equivalent gross used to build a payroll run. */
export function monthlyGross(employee: Employee): number {
  const base = Number(employee.salary_amount ?? 0);
  switch (employee.pay_frequency) {
    case "hourly": return base * 160;
    case "daily": return base * 22;
    case "weekly": return base * 4.333;
    case "bi_weekly": return base * 2.167;
    default: return base;
  }
}

export async function fetchDepartments(companyId: string): Promise<Department[]> {
  const { data } = await supabase
    .from("departments")
    .select("id,name,description")
    .eq("company_id", companyId)
    .order("name");
  return (data ?? []) as Department[];
}

export async function fetchEmployees(companyId: string): Promise<Employee[]> {
  const { data } = await supabase
    .from("employees")
    .select(
      "id,full_name,email,job_title,department_id,employment_type,status,country,start_date,salary_amount,currency,pay_frequency,staffing_commission_rate",
    )
    .eq("company_id", companyId)
    .order("created_at", { ascending: false });
  return (data ?? []).map((e) => ({
    ...e,
    salary_amount: e.salary_amount === null ? null : Number(e.salary_amount),
    staffing_commission_rate: Number(e.staffing_commission_rate),
  })) as Employee[];
}

export async function fetchPayrollRuns(companyId: string): Promise<PayrollRun[]> {
  const { data } = await supabase
    .from("payroll_runs")
    .select("id,period_label,pay_date,pay_frequency,currency,status,total_gross,total_net,total_commission")
    .eq("company_id", companyId)
    .order("pay_date", { ascending: false });
  return (data ?? []).map((r) => ({
    ...r,
    total_gross: Number(r.total_gross),
    total_net: Number(r.total_net),
    total_commission: Number(r.total_commission),
  })) as PayrollRun[];
}

export async function fetchPayslips(runId: string): Promise<Payslip[]> {
  const { data } = await supabase
    .from("payslips")
    .select("id,employee_id,currency,gross_pay,tax,deductions,staffing_commission,net_pay")
    .eq("payroll_run_id", runId);
  return (data ?? []).map((p) => ({
    ...p,
    gross_pay: Number(p.gross_pay),
    tax: Number(p.tax),
    deductions: Number(p.deductions),
    staffing_commission: Number(p.staffing_commission),
    net_pay: Number(p.net_pay),
  })) as Payslip[];
}
