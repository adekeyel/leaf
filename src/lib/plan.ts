// Subscription plan helpers (client-side).
import { supabase } from "@/integrations/supabase/client";

export type PlanTier = "free" | "pro" | "enterprise";

export const PRO_TIERS: PlanTier[] = ["pro", "enterprise"];

export function isProTier(tier: PlanTier | null | undefined) {
  return tier === "pro" || tier === "enterprise";
}

export const PLAN_LABEL: Record<PlanTier, string> = {
  free: "Free",
  pro: "Pro",
  enterprise: "Enterprise",
};

/** Reads the signed-in user's plan tier. Returns null when not signed in. */
export async function fetchMyPlan(): Promise<PlanTier | null> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data } = await supabase
    .from("profiles")
    .select("subscription_tier")
    .eq("id", auth.user.id)
    .maybeSingle();
  return ((data?.subscription_tier as PlanTier | undefined) ?? "free") as PlanTier;
}
