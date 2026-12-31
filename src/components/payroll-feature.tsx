import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/plans";

/** null while loading, then whether the admin has payroll switched on. */
export function usePayrollOn() {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    void db.from("site_content").select("data").eq("key", "features").maybeSingle()
      .then(({ data }: any) => setOn(data?.data?.payroll !== false));
  }, []);
  return on;
}

export function PayrollSwitch() {
  const loaded = usePayrollOn();
  const [changed, setChanged] = useState<boolean | null>(null);
  const on = changed ?? loaded;
  if (on === null) return null;
  const toggle = async () => {
    const { error } = await db.from("site_content").upsert({ key: "features", data: { payroll: !on } });
    if (error) return toast.error(error.message);
    setChanged(!on); toast.success(`Payroll switched ${on ? "off" : "on"}.`);
  };
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 text-sm">
      <p>Payroll for companies is <b>{on ? "ON" : "OFF"}</b>.</p>
      <Button variant="outline" size="sm" onClick={() => void toggle()}>Turn {on ? "off" : "on"}</Button>
    </div>
  );
}

/** Companies pay staff themselves; this gives them the list of who to pay. */
export function PaymentLists({ runs }: { runs: Array<{ id: string; period_label: string; status: string }> }) {
  const download = async (id: string, label: string) => {
    const { data, error } = await db.from("payslips").select("currency,net_pay,employees(full_name,email)").eq("payroll_run_id", id);
    if (error || !data?.length) return toast.error(error?.message ?? "No payslips in this run.");
    // The leading apostrophe stops spreadsheets treating a name as a formula
    const cell = (v: unknown) => `"${String(v ?? "").replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
    const rows = [["Name", "Email", "Currency", "Net pay"], ...data.map((s: any) => [s.employees?.full_name, s.employees?.email, s.currency, s.net_pay])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" }));
    a.download = `payment-list-${label}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="mt-6 rounded-2xl border border-border bg-card p-5 text-sm">
      <p>Pay your staff directly from your own bank or wallet. LEAF does not move salary money. After paying, mark the run as paid.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {runs.filter((r) => r.status !== "cancelled").map((r) => <Button key={r.id} size="sm" variant="outline" onClick={() => void download(r.id, r.period_label)}>Payment list: {r.period_label}</Button>)}
      </div>
    </div>
  );
}
