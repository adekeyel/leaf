// Profile persistence backed by Supabase.
import { supabase } from "@/integrations/supabase/client";

export type ProfileRow = {
  id: string;
  email: string;
  full_name: string | null;
  account_type: "talent" | "company";
  company_name: string | null;
  headline: string | null;
  phone: string | null;
  location: string | null;
  open_to: string | null;
  bio: string | null;
  skills: string[];
  years_experience: number | null;
  recent_employer: string | null;
  salary_expectation: string | null;
  profile_status: string | null;
  avatar_url: string | null;
  cv_url: string | null;
  cv_filename: string | null;
  cac_document_url: string | null;
  cac_filename: string | null;
  cac_uploaded_at: string | null;
  cac_status: "not_submitted" | "pending" | "approved" | "rejected";
  cac_rejection_reason: string | null;
  subscription_tier: "free" | "pro" | "enterprise";
  timezone: string | null;
  language: string | null;
  currency: string | null;
  notification_prefs: Record<string, boolean>;
  privacy_prefs: Record<string, boolean>;
};

export type ProfilePatch = Partial<Omit<ProfileRow, "id" | "email">>;

export async function fetchMyProfile(): Promise<ProfileRow | null> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (error) throw error;
  return (data as ProfileRow | null) ?? null;
}

export async function updateMyProfile(patch: ProfilePatch): Promise<ProfileRow> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not signed in.");

  // Update first — this is the common path and only touches provided columns.
  const { data: updated, error: updateError } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", auth.user.id)
    .select("*")
    .maybeSingle();
  if (updateError) throw updateError;
  if (updated) return updated as ProfileRow;

  // No row yet (e.g. signup trigger did not run) — create it.
  const { data: inserted, error: insertError } = await supabase
    .from("profiles")
    .insert({ id: auth.user.id, email: auth.user.email!, ...patch })
    .select("*")
    .single();
  if (insertError) throw insertError;
  return inserted as ProfileRow;
}


export async function uploadCv(file: File): Promise<{ path: string; filename: string }> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not signed in.");
  const ext = file.name.split(".").pop() ?? "pdf";
  const path = `${auth.user.id}/cv-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("cvs").upload(path, file, {
    upsert: true,
    contentType: file.type || undefined,
  });
  if (error) throw error;
  await updateMyProfile({ cv_url: path, cv_filename: file.name });
  return { path, filename: file.name };
}

export async function getCvSignedUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from("cvs").createSignedUrl(path, 60 * 10);
  if (error) return null;
  return data.signedUrl;
}

export async function uploadAvatar(file: File): Promise<string> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not signed in.");
  const ext = file.name.split(".").pop() ?? "jpg";
  const path = `${auth.user.id}/avatar-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("avatars").upload(path, file, {
    upsert: true,
    contentType: file.type || undefined,
  });
  if (error) throw error;
  const { data } = await supabase.storage.from("avatars").createSignedUrl(path, 60 * 60 * 24 * 365);
  const url = data?.signedUrl ?? path;
  await updateMyProfile({ avatar_url: url });
  return url;
}

export async function uploadCac(file: File): Promise<{ path: string; filename: string }> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Not signed in.");
  const ext = file.name.split(".").pop() ?? "pdf";
  const path = `${auth.user.id}/cac-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("cac-documents").upload(path, file, {
    upsert: true,
    contentType: file.type || undefined,
  });
  if (error) throw error;
  await updateMyProfile({
    cac_document_url: path,
    cac_filename: file.name,
    cac_uploaded_at: new Date().toISOString(),
    cac_status: "pending",
    cac_rejection_reason: null,
  });
  return { path, filename: file.name };
}

export async function getCacSignedUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from("cac-documents")
    .createSignedUrl(path, 60 * 10);
  if (error) return null;
  return data.signedUrl;
}
