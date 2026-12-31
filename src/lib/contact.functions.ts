import { createServerFn } from "@tanstack/react-start";

export const sendContact = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const i = input as Record<string, unknown>;
    const s = (k: string, max: number) => String(i?.[k] ?? "").slice(0, max);
    return { name: s("name", 200), email: s("email", 320), subject: s("subject", 300), message: s("message", 5000), token: s("token", 4000) };
  })
  .handler(async ({ data }) => {
    const { token, ...row } = data;
    if (!row.name || !row.email || !row.message) throw new Error("Please fill in your name, email and message.");
    const secret = process.env.TURNSTILE_SECRET_KEY;
    if (secret) {
      const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: new URLSearchParams({ secret, response: token }),
      });
      const check = (await res.json()) as { success?: boolean };
      if (!check.success) throw new Error("Please complete the security check and try again.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as any).from("contact_messages").insert(row);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
