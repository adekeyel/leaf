// Receives OffPay's payment notifications at POST /api/offpay-webhook

async function validSignature(body: string, signature: string, secret: string) {
  if (!/^[0-9a-f]{64}$/i.test(signature)) return false;
  const bytes = Uint8Array.from(signature.match(/../g)!, (h) => parseInt(h, 16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", key, bytes, new TextEncoder().encode(body));
}

export async function handleOffpayWebhook(request: Request): Promise<Response> {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = process.env.OFFPAY_WEBHOOK_SECRET;
  const key = process.env.OFFPAY_SECRET_KEY;
  if (!secret || !key) return new Response("Webhook not configured", { status: 503 });

  const body = await request.text();
  if (!(await validSignature(body, request.headers.get("x-offpay-signature") ?? "", secret))) {
    return new Response("Invalid signature", { status: 401 });
  }
  let event: { event?: string; data?: { reference?: string; livemode?: boolean } };
  try {
    event = JSON.parse(body);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const reference = event.data?.reference;
  // Test events only count while the app itself is using a test key
  const testEventOnLive = event.data?.livemode === false && !key.startsWith("sk_test_");
  if (event.event !== "charge.success" || !reference || testEventOnLive) return new Response("Ignored");

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const { data: payment, error } = await db.from("payments").select("amount,status").eq("reference", reference).maybeSingle();
  if (error) return new Response("Try again", { status: 500 });
  if (!payment || payment.status !== "pending") return new Response("Nothing to do");

  // The notification only prompts a check: OffPay's own record decides
  const res = await fetch(`https://offpay.arojahroyaltheatre.com.ng/api/v1/charges/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) return new Response("Try again", { status: 500 });
  const charge = ((await res.json()) as { data?: { status?: string; amount?: number } }).data;
  if (charge?.status !== "success" || Number(charge.amount) < Number(payment.amount)) return new Response("Not paid");

  const done = await db.rpc("activate_payment", { _reference: reference });
  return done.error ? new Response("Try again", { status: 500 }) : new Response("OK");
}
