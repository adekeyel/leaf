import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db, naira } from "@/lib/plans";

export function AdminStaffing() {
  const [s, setS] = useState<{ on: boolean; price: string } | null>(null);
  const [rows, setRows] = useState<Array<Record<string, any>>>([]);
  const load = async () => {
    const [a, b] = await Promise.all([
      db.from("site_content").select("data").eq("key", "staffing").maybeSingle(),
      db.from("staffing_requests").select("*").order("created_at", { ascending: false }),
    ]);
    if (a.error || b.error) return toast.error((a.error ?? b.error).message);
    setS({ on: !!a.data?.data?.on, price: String(a.data?.data?.price || "") });
    setRows(b.data ?? []);
  };
  useEffect(() => { void load(); }, []);
  if (!s) return null;
  const save = async (on: boolean) => {
    if (on && !(Number(s.price) > 0)) return toast.error("Set a price before turning staffing on.");
    const { error } = await db.from("site_content").upsert({ key: "staffing", data: { on, price: Number(s.price) || 0 } });
    if (error) toast.error(error.message); else { setS({ ...s, on }); toast.success("Saved."); }
  };
  const setStatus = async (id: string, status: string) => {
    const { error } = await db.from("staffing_requests").update({ status }).eq("id", id);
    if (error) toast.error(error.message); else void load();
  };
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4 text-sm">
      <p>Staffing service is <b>{s.on ? "ON" : "OFF"}</b>.</p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1">Request fee in ₦<Input type="number" min={1} className="w-40" value={s.price} onChange={(e) => setS({ ...s, price: e.target.value })} /></label>
        <Button variant="outline" onClick={() => void save(s.on)}>Save price</Button>
        <Button variant={s.on ? "outline" : "hero"} onClick={() => void save(!s.on)}>Turn {s.on ? "off" : "on"}</Button>
      </div>
      {rows.map((r) => (
        <div key={r.id} className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <div className="min-w-0 flex-1"><p className="font-medium">{r.company}: {r.headcount} × {r.roles}</p><p className="text-muted-foreground">{naira(r.amount)} · {r.details}</p></div>
          <select aria-label="Status" className="h-9 rounded-md border border-input bg-background px-2" value={r.status} onChange={(e) => void setStatus(r.id, e.target.value)}>
            {["awaiting_payment", "paid", "in_progress", "completed", "cancelled"].map((x) => <option key={x} value={x}>{x.replace("_", " ")}</option>)}
          </select>
        </div>
      ))}
    </div>
  );
}
