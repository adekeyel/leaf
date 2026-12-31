// Offers: employer sends, candidate accepts/declines.
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type OfferStatus = Database["public"]["Enums"]["offer_status"];
export type EmploymentType = Database["public"]["Enums"]["employment_type"];
export type PayFrequency = Database["public"]["Enums"]["pay_frequency"];

export type Offer = {
  id: string;
  employer_id: string;
  candidate_id: string;
  job_id: string | null;
  job_title: string;
  salary_amount: number | null;
  currency: string;
  pay_frequency: PayFrequency;
  employment_type: EmploymentType;
  start_date: string | null;
  message: string | null;
  status: OfferStatus;
  created_at: string;
};

const COLS =
  "id,employer_id,candidate_id,job_id,job_title,salary_amount,currency,pay_frequency,employment_type,start_date,message,status,created_at";

function normalize(rows: unknown[]): Offer[] {
  return (rows as Offer[]).map((o) => ({
    ...o,
    salary_amount: o.salary_amount === null ? null : Number(o.salary_amount),
  }));
}

export async function fetchOffersForCandidate(candidateId: string): Promise<Offer[]> {
  const { data, error } = await supabase
    .from("offers")
    .select(COLS)
    .eq("candidate_id", candidateId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return normalize(data ?? []);
}

export async function fetchOffersForEmployer(employerId: string): Promise<Offer[]> {
  const { data, error } = await supabase
    .from("offers")
    .select(COLS)
    .eq("employer_id", employerId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return normalize(data ?? []);
}

export async function createOffer(input: {
  employerId: string;
  candidateId: string;
  jobId?: string | null;
  applicationId?: string | null;
  jobTitle: string;
  salaryAmount?: number | null;
  currency: string;
  payFrequency: PayFrequency;
  employmentType: EmploymentType;
  startDate?: string | null;
  message?: string;
}): Promise<Offer> {
  const { data, error } = await supabase
    .from("offers")
    .insert({
      employer_id: input.employerId,
      candidate_id: input.candidateId,
      job_id: input.jobId ?? null,
      application_id: input.applicationId ?? null,
      job_title: input.jobTitle,
      salary_amount: input.salaryAmount ?? null,
      currency: input.currency,
      pay_frequency: input.payFrequency,
      employment_type: input.employmentType,
      start_date: input.startDate ?? null,
      message: input.message ?? null,
    })
    .select(COLS)
    .single();
  if (error) throw new Error(error.message);
  return normalize([data])[0]!;
}

export async function respondToOffer(offerId: string, status: Extract<OfferStatus, "accepted" | "declined">) {
  const { error } = await supabase
    .from("offers")
    .update({ status, responded_at: new Date().toISOString() })
    .eq("id", offerId);
  if (error) throw new Error(error.message);
}

export async function withdrawOffer(offerId: string) {
  const { error } = await supabase.from("offers").update({ status: "withdrawn" }).eq("id", offerId);
  if (error) throw new Error(error.message);
}
