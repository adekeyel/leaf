// OffPay checkout. The secret key stays on the server.
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const BASE = "https://offpay.4go.com.ng/api/v1";

async function offpay(path: string, body?: unknown) {
  const key = process.env.OFFPAY_SECRET_KEY;
  if (!key) throw new Error("Payments are not set up yet (missing OFFPAY_SECRET_KEY).");
  const res = await fetch(BASE + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20_000),
  });
  const json = (await res.json().catch(() => null)) as {
    success?: boolean;
    message?: string;
    data?: { status: string; amount: number; checkoutUrl?: string };
  } | null;
  if (!res.ok || !json?.success || !json.data) throw new Error(json?.message ?? `OffPay error (${res.status}).`);
  return json.data;
}

// The payments table isn't in the generated types yet.
async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => ({ planId: String((input as { planId?: string })?.planId ?? "") }))
  .handler(async ({ data, context }) => {
    const db = await admin();
    // Price, access level and length always come from the database, never the browser
    const { data: plan } = await db.from("plans").select("*").eq("id", data.planId).eq("active", true).maybeSingle();
    const { data: me } = await db.from("profiles").select("account_type").eq("id", context.userId).single();
    const amount = Number(plan?.price_ngn);
    if (!plan || !(amount > 0) || plan.audience !== me?.account_type) throw new Error("That plan is not available to your account.");
    const reference = `leaf-${crypto.randomUUID()}`;
    // Recorded first, so a successful charge always has a matching row
    const { error } = await db.from("payments").insert({
      reference, amount, user_id: context.userId, plan_id: plan.id, tier: plan.tier, days: plan.duration_days,
    });
    if (error) throw new Error(error.message);
    const origin = new URL(getRequest().url).origin;
    const charge = await offpay("/charges", {
      reference,
      amount,
      narration: `LEAF ${plan.name}, ${plan.duration_days} days`,
      // OffPay only accepts https return addresses
      ...(origin.startsWith("https://") ? { returnUrl: `${origin}/upgrade` } : {}),
    });
    return { checkoutUrl: charge.checkoutUrl! };
  });

/** Asks OffPay about recent unpaid charges and activates any that succeeded. */
export const checkPayments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await admin();
    const { data, error } = await db.from("payments").select("reference,amount")
      .eq("user_id", context.userId).eq("status", "pending")
      .order("created_at", { ascending: false }).limit(5);
    if (error) throw new Error(error.message);
    let activated = false;
    for (const p of data ?? []) {
      const charge = await offpay(`/charges/${encodeURIComponent(p.reference)}`).catch(() => null);
      if (charge?.status !== "success" || Number(charge.amount) < Number(p.amount)) continue;
      const res = await db.rpc("activate_payment", { _reference: p.reference });
      if (res.error) throw new Error(res.error.message);
      activated = true;
    }
    return { activated };
  });
