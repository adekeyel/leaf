import { db } from "@/lib/plans";

export const SITE = "https://leaf.4go.com.ng";

// Roles in the same field are suggested to each other. Add words here as you post new kinds of job.
const FIELDS: Record<string, string[]> = {
  Healthcare: ["doctor", "nurse", "pharmacist", "medical", "midwife", "laboratory", "health", "caregiver", "dentist", "radiographer"],
  Technology: ["developer", "engineer", "software", "programmer", "designer", "data", "network", "it support", "cybersecurity"],
  "Finance and accounting": ["accountant", "accounting", "auditor", "finance", "bookkeeper", "cashier", "banking", "teller"],
  "Sales and marketing": ["sales", "marketing", "business development", "brand", "merchandiser", "social media"],
  "Customer service": ["customer service", "customer care", "call centre", "receptionist", "front desk", "support officer"],
  Education: ["teacher", "tutor", "lecturer", "instructor", "school", "education"],
  Administration: ["administrator", "admin", "secretary", "human resource", "hr", "office", "personal assistant"],
  "Transport and logistics": ["driver", "dispatch", "rider", "logistics", "warehouse", "store keeper", "delivery"],
  Hospitality: ["chef", "cook", "waiter", "hotel", "housekeeper", "caterer", "bartender"],
  "Skilled trades": ["electrician", "technician", "plumber", "mechanic", "welder", "carpenter", "security", "cleaner"],
};

export type Listing = { id: string; title: string; company: string | null; location: string | null; industry: string | null; created_at: string };
export type Found = { term: string; field: string | null; exact: Listing[]; related: Listing[]; latest: Listing[] };

const has = (text: string, word: string) => new RegExp(`\\b${word.replace(/[^a-z0-9 ]/g, "")}`, "i").test(text);
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
export const words = (s: string) => slug(s).replaceAll("-", " ").replace(/\b(jobs?|vacanc(y|ies)|careers?|in|worldwide|nigeria)\b/g, " ").replace(/\s+/g, " ").trim();

export async function publishedJobs(): Promise<Listing[]> {
  try {
    const { data } = await db.from("jobs").select("*").eq("status", "published")
      .order("created_at", { ascending: false }).limit(1000);
    return data ?? [];
  } catch {
    return [];
  }
}

/** Exact matches first, then open roles from the same field, clearly kept apart. */
export function findJobs(jobs: Listing[], query: string): Found {
  const term = words(query);
  const text = (j: Listing) => `${j.title} ${j.industry ?? ""} ${j.location ?? ""}`;
  const exact = term ? jobs.filter((j) => term.split(" ").every((w) => has(text(j), w))) : [];
  const field = Object.keys(FIELDS).find((f) => has(term, f.toLowerCase()) || FIELDS[f].some((w) => has(term, w))) ?? null;
  const related = field ? jobs.filter((j) => !exact.includes(j) && FIELDS[field].some((w) => has(`${j.title} ${j.industry ?? ""}`, w))) : [];
  return { term, field, exact: exact.slice(0, 30), related: related.slice(0, 12), latest: exact.length || related.length ? [] : jobs.slice(0, 6) };
}

/** Search pages worth listing for Google: each has something real to show. */
export function landingTerms(jobs: Listing[]) {
  const candidates = [...jobs.flatMap((j) => [j.title, j.industry ?? "", j.location ?? ""]), ...Object.values(FIELDS).flat()];
  return [...new Set(candidates.map((c) => slug(words(c))).filter(Boolean))].filter((t) => {
    const found = findJobs(jobs, t);
    return found.exact.length + found.related.length > 0;
  });
}
