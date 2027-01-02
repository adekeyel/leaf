import { SITE } from "@/lib/seo";
import { useSalary } from "@/components/currency";
import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MapPin, Building2, Briefcase, Clock, Sparkles, Share2, CheckCircle2, Loader2 } from "lucide-react";
import { PublicOrDashboard } from "@/components/public-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { CvPicker } from "@/components/cv-picker";
import { SaveJobButton } from "@/components/saved-jobs";
import { useAuth } from "@/lib/auth";
import { aiJobMatch } from "@/lib/ai.functions";
import { useServerFn } from "@tanstack/react-start";

type Job = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  type: string | null;
  salary: string | null;
  description: string | null;
  tags: string[] | null;
  created_at: string;
  employer_id: string;
};

export const Route = createFileRoute("/jobs/$jobId")({
  // Loaded on the server so search engines can read the job
  loader: async ({ params }) => {
    const byId = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(params.jobId);
    let job: any = null;
    try {
      const { data } = await (supabase as any).from("jobs").select("*").eq(byId ? "id" : "slug", params.jobId).eq("status", "published").maybeSingle();
      job = data;
    } catch {
      return null;
    }
    // Old links with the long code move to the readable address
    if (byId && job?.slug) throw redirect({ to: "/jobs/$jobId", params: { jobId: job.slug }, statusCode: 301 });
    return job;
  },
  head: ({ loaderData: job, params }) => (job ? jobHead(job, params.jobId) : { meta: [{ title: "Job details — LEAF" }, { name: "robots", content: "noindex" }] }),
  component: JobDetail,
});

function jobHead(job: any, id: string) {
  const name = `${job.title} at ${job.company || "LEAF"}`;
  const description = String(job.description ?? name).replace(/\s+/g, " ").slice(0, 155);
  const url = `${SITE}/jobs/${job.slug || id}`;
  const country = job.country || String(job.location ?? "").split(",").slice(1).pop()?.trim();
  const remote = job.work_mode === "remote";
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const data = {
    "@context": "https://schema.org/", "@type": "JobPosting", title: job.title, datePosted: job.created_at,
    description: esc(String(job.description ?? name)).replace(/\n/g, "<br>"),
    hiringOrganization: { "@type": "Organization", name: job.company || "LEAF" },
    employmentType: ({ full_time: "FULL_TIME", part_time: "PART_TIME", contract: "CONTRACTOR", freelance: "CONTRACTOR", internship: "INTERN", temporary: "TEMPORARY", volunteer: "VOLUNTEER" } as Record<string, string>)[job.employment_type],
    ...(remote
      ? { jobLocationType: "TELECOMMUTE", ...(job.country ? { applicantLocationRequirements: { "@type": "Country", name: job.country } } : {}) }
      : { jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: job.location, ...(country ? { addressCountry: country } : {}) } } }),
    ...(job.salary_min ? { baseSalary: { "@type": "MonetaryAmount", currency: job.salary_currency || "NGN",
      value: { "@type": "QuantitativeValue", minValue: Number(job.salary_min), maxValue: Number(job.salary_max || job.salary_min), unitText: "MONTH" } } } : {}),
    url,
  };
  return {
    meta: [{ title: `${name} | LEAF` }, { name: "description", content: description }, { property: "og:title", content: name }, { property: "og:description", content: description }],
    links: [{ rel: "canonical", href: url }],
    // "<" is escaped so job text can never close the script tag
    scripts: [{ type: "application/ld+json", children: JSON.stringify(data).replace(/</g, "\\u003c") }],
  };
}

function JobDetail() {
  const { jobId: address } = Route.useParams();
  const jobId: string = (Route.useLoaderData() as any)?.id ?? address;
  const { user } = useAuth();
  const [cvId, setCvId] = useState("");
  const initial = Route.useLoaderData() as Job | null;
  const [job, setJob] = useState<Job | null>(initial);
  const salaryText = useSalary(job);
  const [loading, setLoading] = useState(!initial);
  const [match, setMatch] = useState<{ score: number; summary: string; reasons: string[] } | null>(null);
  const [matching, setMatching] = useState(false);
  const [applying, setApplying] = useState(false);
  const runMatch = useServerFn(aiJobMatch);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("jobs").select("*").eq("id", jobId).maybeSingle();
      setJob(data as Job | null);
      setLoading(false);
    })();
  }, [jobId]);

  const analyzeFit = async () => {
    setMatching(true);
    try {
      const res = await runMatch({ data: { jobId, cvId } });
      setMatch(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI match failed.");
    } finally {
      setMatching(false);
    }
  };

  const apply = async () => {
    if (!user) { toast.error("Sign in to apply."); return; }
    setApplying(true);
    const { error } = await supabase.from("applications").insert({ job_id: jobId, applicant_id: user.id, ...(cvId ? { cv_id: cvId } : {}) } as never);
    setApplying(false);
    if (error) toast.error(error.code === "23505" ? "You have already applied for this job." : error.message);
    else toast.success("Application submitted.");
  };

  if (loading) return <PublicOrDashboard role="talent" title="Loading…"><Loader2 className="h-4 w-4 animate-spin" /></PublicOrDashboard>;
  if (!job) return <PublicOrDashboard role="talent" title="Job not found"><p className="text-sm text-muted-foreground">This role no longer exists.</p></PublicOrDashboard>;

  return (
    <PublicOrDashboard role="talent" title={job.title} description={`${job.company ?? "Company"} · ${job.location ?? "Remote"}`}>
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{job.company ?? "—"}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{job.location ?? "Remote"}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" />{job.type ?? "—"}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{new Date(job.created_at).toLocaleDateString()}</span>
            </div>
            {(job.tags?.length ?? 0) > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {job.tags!.map((t) => <Badge key={t} variant="secondary">{t}</Badge>)}
              </div>
            )}
            <CvPicker jobId={jobId} userId={user?.id} value={cvId} onChange={setCvId} />
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="hero" size="lg" disabled={applying} onClick={apply}>{applying ? "Applying…" : "Apply with LEAF"}</Button>
              <SaveJobButton jobId={jobId} />
              <Button variant="ghost" size="lg" onClick={() => { void navigator.clipboard.writeText(window.location.href); toast.success("Link copied"); }}><Share2 className="mr-1.5 h-4 w-4" />Share</Button>
            </div>
          </div>

          <dl className="mb-4 flex flex-wrap gap-2 text-sm">
            {([
              ["Work mode", (job as any).work_mode], ["Type", (job as any).employment_type], ["Salary", salaryText],
              ["Experience", (job as any).min_experience != null ? `${(job as any).min_experience}+ years` : null],
              ["Education", (job as any).education_required], ["Industry", (job as any).industry],
            ] as Array<[string, string | null | undefined]>).filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="rounded-lg border border-border bg-card px-3 py-2">
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className="font-medium capitalize">{String(v).replace(/_/g, " ")}</dd>
              </div>
            ))}
          </dl>

          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-xl mb-2">About the role</h2>
            <div className="whitespace-pre-wrap text-sm text-muted-foreground">{(job.description ?? "No description provided.").split("\n").map((line: string, n: number) =>
                /^[A-Z][A-Z ]{3,}$/.test(line.trim())
                  ? <h3 key={n} className="mt-2 text-base font-semibold text-foreground">{line.trim().charAt(0) + line.trim().slice(1).toLowerCase()}</h3>
                  : <span key={n}>{line}{"\n"}</span>)}</div>
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-border bg-gradient-to-br from-leaf-mint/40 via-card to-accent/10 p-6">
            <div className="flex items-center gap-2 text-sm text-primary"><Sparkles className="h-4 w-4" />AI Match analysis</div>
            {match ? (
              <>
                <div className="mt-3 flex items-end gap-2">
                  <span className="text-5xl font-display font-semibold text-primary">{match.score}</span>
                  <span className="text-sm text-muted-foreground pb-2">/ 100</span>
                </div>
                <p className="text-sm text-muted-foreground mt-2">{match.summary}</p>
                <ul className="mt-4 space-y-2 text-sm">
                  {match.reasons.map((s) => (
                    <li key={s} className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />{s}</li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground mt-2">Ask AI how well this role matches your profile.</p>
                <Button variant="hero" size="sm" className="mt-3" disabled={matching || !user} onClick={analyzeFit}>
                  {matching ? <><Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />Analyzing…</> : "Analyze fit"}
                </Button>
              </>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <h3 className="font-display font-semibold">More on LEAF</h3>
            <p className="text-sm text-muted-foreground mt-2">Complete your profile so LEAF can surface the best-fit roles automatically.</p>
            <Button asChild variant="outline" className="w-full mt-4"><Link to="/jobs">View other roles</Link></Button>
          </div>
        </aside>
      </div>
    </PublicOrDashboard>
  );
}
