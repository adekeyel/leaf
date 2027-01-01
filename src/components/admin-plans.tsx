import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PayrollSwitch } from "@/components/payroll-feature";
import { CurrencyRates } from "@/components/currency";
import { FEATURES } from "@/lib/features";
import { AdminStaffing } from "@/components/admin-staffing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db, fetchPlans, naira, type Plan } from "@/lib/plans";

const blank = { id: "", name: "", audience: "talent", price_ngn: "", duration_days: "30", tier: "pro", features: "", active: true, sort: "0", max_jobs: "", max_seats: "", modules: null as string[] | null };
const select = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

export function AdminPlans() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [f, setF] = useState<typeof blank | null>(null);
  const load = () => fetchPlans().then(setPlans).catch((e) => toast.error(e.message));
  useEffect(() => { void load(); }, []);
  const set = (k: keyof typeof blank, v: string | boolean) => setF((x) => x && { ...x, [k]: v });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ...rest } = f!;
    const row = {
      ...rest,
      price_ngn: rest.tier !== "free" && rest.price_ngn ? Number(rest.price_ngn) : null,
      duration_days: Number(rest.duration_days),
      sort: Number(rest.sort),
      max_jobs: rest.max_jobs === "" ? null : Number(rest.max_jobs),
      max_seats: rest.max_seats === "" ? null : Number(rest.max_seats),
      features: rest.features.split("\n").map((s) => s.trim()).filter(Boolean),
    };
    const { error } = id ? await db.from("plans").update(row).eq("id", id) : await db.from("plans").insert(row);
    if (error) return toast.error(error.message);
    toast.success("Plan saved."); setF(null); void load();
  };
  const remove = async (p: Plan) => {
    if (!window.confirm(`Delete the ${p.name} plan?`)) return;
    const { error } = await db.from("plans").delete().eq("id", p.id);
    if (error) toast.error(error.message); else void load();
  };
  const field = (label: string, node: React.ReactNode) => <label className="text-sm font-medium space-y-1 block">{label}{node}</label>;
  const input = (k: "name" | "price_ngn" | "duration_days" | "sort", type = "number") => (
    <Input type={type} min={type === "number" ? (k === "sort" ? 0 : 1) : undefined} required={k !== "price_ngn"} value={f![k]} onChange={(e) => set(k, e.target.value)} />
  );

  return (
    <div className="space-y-4">
      <PayrollSwitch />
      <AdminStaffing />
      <CurrencyRates />
      <Button variant="hero" onClick={() => setF(blank)}>New plan</Button>
      {f && (
        <form onSubmit={save} className="rounded-xl border border-border bg-card p-5 grid sm:grid-cols-3 gap-4">
          {field("Name", input("name", "text"))}
          {field("Price in ₦ (empty = not for sale)", input("price_ngn"))}
          {field("Days", input("duration_days"))}
          {field("For", <select className={select} value={f.audience} onChange={(e) => set("audience", e.target.value)}><option value="talent">Job seekers</option><option value="company">Companies</option></select>)}
          {field("Access level", <select className={select} value={f.tier} onChange={(e) => set("tier", e.target.value)}><option value="free">Free</option><option value="pro">Pro</option><option value="enterprise">Enterprise</option></select>)}
          {field("Display order", input("sort"))}
          <fieldset className="sm:col-span-3">
            <legend className="text-sm font-medium">What this plan unlocks</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {FEATURES[f.audience as "company" | "talent"].map(([key, name]) => {
                const chosen = f.modules ?? FEATURES[f.audience as "company" | "talent"].map(([k]) => k);
                return <label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={chosen.includes(key)}
                  onChange={(e) => setF((x) => x && { ...x, modules: e.target.checked ? [...chosen, key] : chosen.filter((k) => k !== key) })} />{name}</label>;
              })}
            </div>
          </fieldset>
          {f.audience === "company" && (["max_jobs", "max_seats"] as const).map((k) => <div key={k}>{field(k === "max_jobs" ? "Live job limit (empty = unlimited)" : "Recruiter seat limit (empty = unlimited)", <Input type="number" min={0} value={f[k]} onChange={(e) => set(k, e.target.value)} />)}</div>)}
          <div className="sm:col-span-3">{field("Features, one per line", <textarea rows={4} className="w-full rounded-md border border-input bg-background p-3 text-sm" value={f.features} onChange={(e) => set("features", e.target.value)} />)}</div>
          <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={f.active} onChange={(e) => set("active", e.target.checked)} />Visible to customers</label>
          <div className="sm:col-span-2 flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setF(null)}>Cancel</Button><Button variant="hero">Save plan</Button></div>
        </form>
      )}
      <div className="rounded-xl border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left"><tr>{["Plan", "For", "Price", "Days", "Status", ""].map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {plans.map((p) => (
              <tr key={p.id} className="border-t border-border">
                <td className="px-4 py-3 font-medium">{p.name}</td>
                <td className="px-4 py-3">{p.audience === "talent" ? "Job seekers" : "Companies"}</td>
                <td className="px-4 py-3 tabular-nums">{p.tier === "free" ? "Free" : p.price_ngn ? naira(p.price_ngn) : "Not set"}</td>
                <td className="px-4 py-3">{p.duration_days}</td>
                <td className="px-4 py-3">{p.active ? "Visible" : "Hidden"}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <Button size="sm" variant="ghost" onClick={() => setF({ ...p, price_ngn: String(p.price_ngn ?? ""), duration_days: String(p.duration_days), sort: String(p.sort), modules: (p as any).modules ?? null, max_jobs: String((p as any).max_jobs ?? ""), max_seats: String((p as any).max_seats ?? ""), features: p.features.join("\n") })}>Edit</Button>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => void remove(p)}>Delete</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
