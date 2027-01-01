import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site-layout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { checkPayments, startStaffing } from "@/lib/offpay.functions";
import { db, naira } from "@/lib/plans";
import { useStaffing } from "@/lib/staffing";

export const Route = createFileRoute("/staffing")({ component: StaffingPage });

function StaffingPage() {
  const staffing = useStaffing();
  const { user } = useAuth();
  const start = useServerFn(startStaffing);
  const check = useServerFn(checkPayments);
  const [f, setF] = useState({ roles: "", headcount: "1", details: "" });
  const [mine, setMine] = useState<Array<Record<string, any>>>([]);
  const [busy, setBusy] = useState(false);
  const load = () => db.from("staffing_requests").select("*").eq("company_id", user!.id).order("created_at", { ascending: false }).then(({ data }: any) => setMine(data ?? []));
  const run = async (task: () => Promise<unknown>) => {
    setBusy(true);
    try { await task(); } catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong."); } finally { setBusy(false); }
  };
  useEffect(() => { if (user?.id) void run(async () => { await check(); await load(); }); }, [user?.id]);
  const box = "w-full rounded-md border border-input bg-background p-3 text-sm";

  return (
    <SiteLayout>
      <div className="container-leaf max-w-2xl py-12 space-y-5">
        <h1 className="text-3xl">Staffing services</h1>
        {!staffing ? <p>Loading…</p> : !staffing.on || !staffing.price ? <p>Staffing is not available at the moment.</p> : (
          <>
            <p className="text-muted-foreground">Tell us who you need and we will recruit for you. Request fee: <b>{naira(staffing.price)}</b>, paid with OffPay.</p>
            {user ? (
              <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void run(async () => {
                window.location.href = (await start({ data: { ...f, headcount: Number(f.headcount) } })).checkoutUrl;
              }); }}>
                <input required aria-label="Roles needed" placeholder="Roles needed, e.g. cashiers, drivers" className={box} value={f.roles} onChange={(e) => setF({ ...f, roles: e.target.value })} />
                <input required type="number" min={1} aria-label="Number of people" className={box} value={f.headcount} onChange={(e) => setF({ ...f, headcount: e.target.value })} />
                <textarea rows={5} aria-label="Details" placeholder="Location, start date, requirements" className={box} value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} />
                <Button variant="hero" disabled={busy}>Pay and send request</Button>
                <Button type="button" variant="outline" disabled={busy} onClick={() => void run(async () => { await check(); await load(); })}>I have paid, check now</Button>
              </form>
            ) : <Button asChild variant="hero"><Link to="/signin">Sign in as a company to apply</Link></Button>}
          </>
        )}
        {mine.map((r) => <p key={r.id} className="rounded-xl border border-border bg-card p-4 text-sm">{r.headcount} × {r.roles} · <b className="capitalize">{r.status.replace("_", " ")}</b></p>)}
      </div>
    </SiteLayout>
  );
}
