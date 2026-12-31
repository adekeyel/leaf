import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { db, fetchPlans, naira, type Plan } from "@/lib/plans";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { checkPayments, startCheckout } from "@/lib/offpay.functions";

export const Route = createFileRoute("/upgrade")({
  head: () => ({ meta: [{ title: "Choose a plan — LEAF" }] }),
  component: Upgrade,
});

function Upgrade() {
  const { user } = useAuth();
  const start = useServerFn(startCheckout);
  const check = useServerFn(checkPayments);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [busy, setBusy] = useState(false);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    try { await task(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong."); }
    finally { setBusy(false); }
  };
  const confirm = (quiet: boolean) => run(async () => {
    const { activated } = await check();
    if (activated) toast.success("Payment confirmed. Your plan is active.");
    else if (!quiet) toast.info("No completed payment found yet.");
  });

  useEffect(() => {
    if (!user?.id) return;
    void run(async () => {
      const { data } = await db.from("profiles").select("account_type").eq("id", user.id).single();
      setPlans((await fetchPlans()).filter((p) => p.active && p.price_ngn && p.audience === data?.account_type));
    });
  }, [user?.id]);
  useEffect(() => { if (user?.id) void confirm(true); }, [user?.id]);

  return (
    <div className="min-h-screen grid place-items-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 space-y-4">
        <h1 className="text-2xl">Choose a plan</h1>
        <p className="text-sm text-muted-foreground">Pay from your OffPay wallet. Plans do not renew by themselves.</p>
        {user ? (
          <>
            {plans.length === 0 && <p className="text-sm">No plans are on sale for your account yet.</p>}
            {plans.map((p) => (
              <Button key={p.id} variant="hero" className="w-full" disabled={busy}
                onClick={() => void run(async () => { window.location.href = (await start({ data: { planId: p.id } })).checkoutUrl; })}>
                {p.name}: {naira(p.price_ngn!)} for {p.duration_days} days
              </Button>
            ))}
            <Button variant="outline" className="w-full" disabled={busy} onClick={() => void confirm(false)}>
              I have paid, check now
            </Button>
          </>
        ) : <Button asChild variant="hero" className="w-full"><Link to="/signin">Sign in to upgrade</Link></Button>}
        <Link to="/" className="block text-sm text-primary">Go to home page</Link>
      </div>
    </div>
  );
}
