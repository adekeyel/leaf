import { createServerFn } from "@tanstack/react-start";

/** Saves the CAC file chosen during sign-up, before the email is confirmed. */
export const uploadSignupCac = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const i = input as { userId?: string; filename?: string; base64?: string };
    return { userId: String(i?.userId ?? ""), filename: String(i?.filename ?? "").slice(0, 200), base64: String(i?.base64 ?? "") };
  })
  .handler(async ({ data }) => {
    const ext = data.filename.split(".").pop()?.toLowerCase() ?? "";
    const type = ({ pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" } as Record<string, string>)[ext];
    if (!type || !data.base64 || data.base64.length > 14_000_000) throw new Error("Upload a PDF, JPG or PNG under 10 MB.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    // Only for a company account created moments ago, still unconfirmed, with no document yet
    const { data: found } = await admin.auth.admin.getUserById(data.userId);
    const u = found?.user;
    const fresh = u && !u.email_confirmed_at && u.user_metadata?.account_type === "company" && Date.now() - Date.parse(u.created_at) < 15 * 60_000;
    const { data: profile } = await admin.from("profiles").select("cac_document_url").eq("id", data.userId).maybeSingle();
    if (!fresh || !profile || profile.cac_document_url) throw new Error("This upload is not allowed.");
    const path = `${data.userId}/cac-${Date.now()}.${ext}`;
    const up = await admin.storage.from("cac-documents").upload(path, Uint8Array.from(atob(data.base64), (c) => c.charCodeAt(0)), { contentType: type });
    if (up.error) throw new Error(up.error.message);
    const { error } = await admin.from("profiles").update({
      cac_document_url: path, cac_filename: data.filename, cac_uploaded_at: new Date().toISOString(), cac_status: "pending",
    }).eq("id", data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
