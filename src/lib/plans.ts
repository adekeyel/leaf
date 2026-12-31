import { supabase } from "@/integrations/supabase/client";

export type Plan = {
  id: string; name: string; audience: "talent" | "company"; price_ngn: number | null;
  duration_days: number; tier: "free" | "pro" | "enterprise"; features: string[]; active: boolean; sort: number;
};

// These tables are newer than the generated types.
export const db = supabase as any;

export async function fetchPlans(): Promise<Plan[]> {
  const { data, error } = await db.from("plans").select("*").order("sort");
  if (error) throw new Error(error.message);
  return data;
}
export const naira = (n: number) => `₦${Number(n).toLocaleString()}`;
