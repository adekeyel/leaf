// Web Push sender (VAPID). Messages carry no content; the device fetches it from here.
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
const b64 = (b: ArrayBuffer | Uint8Array | string) =>
  btoa(typeof b === "string" ? b : String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
const unb64 = (s: string) => Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));

async function vapidHeader(endpoint: string, publicKey: string, privateKey: string) {
  const pub = unb64(publicKey);
  const key = await crypto.subtle.importKey("jwk",
    { kty: "EC", crv: "P-256", x: b64(pub.slice(1, 33)), y: b64(pub.slice(33, 65)), d: privateKey },
    { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const data = `${b64(JSON.stringify({ typ: "JWT", alg: "ES256" }))}.${b64(JSON.stringify({
    aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 3600, sub: "mailto:admin@4go.com.ng" }))}`;
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(data));
  return `vapid t=${data}.${b64(sig)}, k=${publicKey}`;
}

export async function handlePush(request: Request): Promise<Response> {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const input = (await request.json().catch(() => ({}))) as { read?: string; send?: string[] };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const table = () => (supabaseAdmin as any).from("push_subscriptions");

  // A device asking what to show: its endpoint is a secret only it and this server know
  if (input.read) {
    const { data } = await table().select("title,body,link").eq("endpoint", input.read).maybeSingle();
    return Response.json(data ?? {});
  }

  const secret = process.env.PUSH_SECRET;
  if (!secret || request.headers.get("x-push-secret") !== secret) return new Response("Forbidden", { status: 403 });
  const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return new Response("Push keys are not set", { status: 503 });

  const targets = (input.send ?? []).filter((e) => {
    try { return new URL(e).protocol === "https:" && PUSH_HOSTS.test(new URL(e).hostname); } catch { return false; }
  });
  let sent = 0;
  for (let i = 0; i < targets.length; i += 20) {
    await Promise.all(targets.slice(i, i + 20).map(async (endpoint) => {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { Authorization: await vapidHeader(endpoint, publicKey, privateKey), TTL: "86400", Urgency: "high" },
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok) sent++;
        if (res.status === 404 || res.status === 410) await table().delete().eq("endpoint", endpoint);
      } catch (e) {
        console.error("push failed", e);
      }
    }));
  }
  return Response.json({ sent });
}
