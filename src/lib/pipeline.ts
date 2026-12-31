import { supabase } from "@/integrations/supabase/client";

/** Canonical application stages used across the recruiter UI. */
export const APPLICATION_STAGES = [
  "applied",
  "shortlisted",
  "interview",
  "offer",
  "hired",
  "rejected",
] as const;

export type ApplicationStage = (typeof APPLICATION_STAGES)[number];

export const STAGE_LABELS: Record<ApplicationStage, string> = {
  applied: "Applied",
  shortlisted: "Shortlisted",
  interview: "Interview",
  offer: "Offer",
  hired: "Hired",
  rejected: "Rejected",
};

export function normalizeStage(status: string | null | undefined): ApplicationStage {
  const s = (status ?? "").toLowerCase();
  return (APPLICATION_STAGES as readonly string[]).includes(s)
    ? (s as ApplicationStage)
    : "applied";
}

export function nextStage(stage: ApplicationStage): ApplicationStage | null {
  const order: ApplicationStage[] = ["applied", "shortlisted", "interview", "offer", "hired"];
  const i = order.indexOf(stage);
  if (i === -1 || i === order.length - 1) return null;
  return order[i + 1]!;
}

export type PipelineApplication = {
  id: string;
  job_id: string;
  applicant_id: string;
  status: ApplicationStage;
  cover_note: string | null;
  created_at: string;
  job_title: string;
  candidate_name: string;
  candidate_headline: string | null;
  priority: boolean;
};

/** All applications across the employer's jobs, joined with job + candidate. */
export async function fetchEmployerApplications(employerId: string): Promise<PipelineApplication[]> {
  const { data: jobs, error: jobsError } = await supabase
    .from("jobs")
    .select("id,title")
    .eq("employer_id", employerId);
  if (jobsError) throw jobsError;
  const jobRows = jobs ?? [];
  if (jobRows.length === 0) return [];
  const titles = new Map(jobRows.map((j) => [j.id, j.title]));

  const { data, error } = await supabase
    .from("applications")
    .select(
      "id,cv_snapshot,job_id,applicant_id,status,cover_note,created_at",
    )
    .in("job_id", jobRows.map((j) => j.id))
    .order("created_at", { ascending: false });
  if (error) throw error;

  const { data: cards } = await (supabase as any).rpc("contact_cards", { _ids: (data ?? []).map((a: any) => a.applicant_id) });
  return (data ?? []).map((a) => {
    const profile = cards?.find((c: any) => c.id === a.applicant_id);
    return {
      id: a.id,
      job_id: a.job_id,
      applicant_id: a.applicant_id,
      status: normalizeStage(a.status),
      cover_note: a.cover_note,
      created_at: a.created_at,
      job_title: titles.get(a.job_id) ?? "Role",
      candidate_name: profile?.full_name ?? "Candidate",
      candidate_headline: null,
      ...((a as any).cv_snapshot ? { candidate_headline: (a as any).cv_snapshot.headline } : {}),
      priority: Boolean(profile?.priority),
    };
  }).sort((a, b) => Number(b.priority) - Number(a.priority));
}

export async function setApplicationStage(id: string, status: ApplicationStage): Promise<void> {
  const { error } = await supabase.from("applications").update({ status }).eq("id", id);
  if (error) throw error;
}
