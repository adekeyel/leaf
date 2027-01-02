import { RelatedJobs } from "@/components/related-jobs";
import { nested } from "@/components/nested";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, MapPin, Building2, Briefcase, Sparkles, X } from "lucide-react";
import { PublicOrDashboard } from "@/components/public-layout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import { EmptyState } from "@/components/empty-state";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/jobs")({
  head: () => ({
    meta: [
      { title: "Browse jobs — LEAF" },
      { name: "description", content: "Search verified global roles on LEAF by location, work mode, employment type, salary and experience." },
      { property: "og:title", content: "Browse jobs — LEAF" },
      { property: "og:description", content: "Search verified global roles by location, work mode, employment type, salary and experience." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: nested(JobsPage),
});

type JobRow = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  type: string | null;
  salary: string | null;
  tags: string[];
  country: string | null;
  state: string | null;
  city: string | null;
  work_mode: string;
  employment_type: string;
  industry: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  min_experience: number | null;
  education_required: string | null;
  featured: boolean;
  created_at: string;
};

const ANY = "any";

const WORK_MODES = ["onsite", "remote", "hybrid"];
const EMPLOYMENT_TYPES = [
  "full_time", "part_time", "contract", "freelance", "internship",
  "apprenticeship", "temporary", "seasonal", "gig", "volunteer",
];
const EDUCATION = ["none", "primary", "secondary", "vocational", "diploma", "bachelor", "master", "phd", "professional"];

const pretty = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

function JobsPage() {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [place, setPlace] = useState("");
  const [workMode, setWorkMode] = useState(ANY);
  const [employmentType, setEmploymentType] = useState(ANY);
  const [industry, setIndustry] = useState(ANY);
  const [education, setEducation] = useState(ANY);
  const [minSalary, setMinSalary] = useState("");
  const [maxExperience, setMaxExperience] = useState("");

  // Searches started on the home page arrive in the address bar
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setQ(p.get("q") ?? "");
    setPlace(p.get("location") ?? "");
    setWorkMode(p.get("mode") ?? ANY);
    setEmploymentType(p.get("type") ?? ANY);
  }, []);
  const [sort, setSort] = useState("recent");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error: err } = await supabase
        .from("jobs")
        .select(
          "id,title,company,location,type,salary,tags,country,state,city,work_mode,employment_type,industry,salary_min,salary_max,salary_currency,min_experience,education_required,featured,created_at",
        )
        .eq("status", "published")
        .order("featured", { ascending: false })
        .order("created_at", { ascending: false });
      if (cancelled) return;
      if (err) setError(err.message);
      else setJobs((data ?? []) as JobRow[]);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const industries = useMemo(
    () => Array.from(new Set(jobs.map((j) => j.industry).filter(Boolean) as string[])).sort(),
    [jobs],
  );

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const placeTerm = place.trim().toLowerCase();
    const minSal = Number(minSalary) || 0;
    const maxExp = maxExperience === "" ? null : Number(maxExperience);

    const rows = jobs.filter((j) => {
      if (term) {
        const hay = [j.title, j.company, j.industry, ...(j.tags ?? [])].join(" ").toLowerCase();
        if (!hay.includes(term)) return false;
      }
      if (placeTerm) {
        const hay = [j.location, j.city, j.state, j.country, j.work_mode].join(" ").toLowerCase();
        if (!hay.includes(placeTerm)) return false;
      }
      if (workMode !== ANY && j.work_mode !== workMode) return false;
      if (employmentType !== ANY && j.employment_type !== employmentType) return false;
      if (industry !== ANY && j.industry !== industry) return false;
      if (education !== ANY && j.education_required !== education) return false;
      if (minSal > 0 && (j.salary_max ?? j.salary_min ?? 0) < minSal) return false;
      if (maxExp !== null && (j.min_experience ?? 0) > maxExp) return false;
      return true;
    });

    const salaryOf = (j: JobRow) => j.salary_max ?? j.salary_min ?? 0;
    if (sort === "salary") return [...rows].sort((a, b) => salaryOf(b) - salaryOf(a));
    if (sort === "recent") return [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at));
    return rows;
  }, [jobs, q, place, workMode, employmentType, industry, education, minSalary, maxExperience, sort]);

  const activeFilters =
    [workMode, employmentType, industry, education].filter((v) => v !== ANY).length +
    (minSalary ? 1 : 0) + (maxExperience ? 1 : 0);

  const reset = () => {
    setWorkMode(ANY); setEmploymentType(ANY); setIndustry(ANY); setEducation(ANY);
    setMinSalary(""); setMaxExperience("");
  };

  const salaryLabel = (j: JobRow) => {
    if (j.salary_min || j.salary_max) {
      const fmt = (n: number) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n);
      const range = j.salary_min && j.salary_max
        ? `${fmt(j.salary_min)}–${fmt(j.salary_max)}`
        : fmt((j.salary_max ?? j.salary_min) as number);
      return `${j.salary_currency} ${range}`;
    }
    return j.salary ?? "—";
  };

  return (
    <PublicOrDashboard role="talent" title="Browse jobs" description="Search verified global roles by location, work mode, pay and experience.">
      <div className="rounded-2xl border border-border bg-card p-4 md:p-6">
        <div className="grid gap-3 md:grid-cols-[1fr_1fr]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Job title, skill, company or industry" className="pl-9" />
          </div>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Country, city or Remote" className="pl-9" />
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label className="text-xs text-muted-foreground">Work mode</Label>
            <Select value={workMode} onValueChange={setWorkMode}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>Any work mode</SelectItem>
                {WORK_MODES.map((m) => <SelectItem key={m} value={m}>{pretty(m)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Employment type</Label>
            <Select value={employmentType} onValueChange={setEmploymentType}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>Any type</SelectItem>
                {EMPLOYMENT_TYPES.map((m) => <SelectItem key={m} value={m}>{pretty(m)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Industry</Label>
            <Select value={industry} onValueChange={setIndustry}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>Any industry</SelectItem>
                {industries.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Education required</Label>
            <Select value={education} onValueChange={setEducation}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>Any education</SelectItem>
                {EDUCATION.map((m) => <SelectItem key={m} value={m}>{pretty(m)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Minimum salary</Label>
            <Input className="mt-1" type="number" min={0} value={minSalary} onChange={(e) => setMinSalary(e.target.value)} placeholder="e.g. 3000" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Max years experience required</Label>
            <Input className="mt-1" type="number" min={0} value={maxExperience} onChange={(e) => setMaxExperience(e.target.value)} placeholder="e.g. 3" />
          </div>
        </div>

        {activeFilters > 0 && (
          <div className="mt-4 flex items-center gap-2">
            <Badge variant="secondary" className="rounded-full">{activeFilters} filter{activeFilters === 1 ? "" : "s"} active</Badge>
            <Button variant="ghost" size="sm" onClick={reset}><X className="mr-1 h-3.5 w-3.5" />Clear filters</Button>
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {loading ? "Loading roles…" : `${filtered.length} role${filtered.length === 1 ? "" : "s"}`}
          {error && <span className="ml-2 text-destructive">· {error}</span>}
        </p>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="text-sm bg-transparent border border-border rounded-lg px-3 py-1.5"
        >
          <option value="recent">Most recent</option>
          <option value="salary">Highest salary</option>
          <option value="featured">Featured first</option>
        </select>
      </div>

      {!loading && filtered.length === 0 && (
        <div className="mt-4">
          <EmptyState
            icon={Briefcase}
            title={jobs.length === 0 ? "No jobs available yet" : "No roles match your filters"}
            description={
              error
                ? "We couldn't reach the jobs service. Please try again shortly."
                : jobs.length === 0
                  ? "New roles are added continuously — complete your profile so LEAF AI can alert you."
                  : "Try widening your salary, work mode or experience filters."
            }
          />
        </div>
      )}

      {!loading && filtered.length === 0 && <RelatedJobs query={q} />}

      {filtered.length > 0 && (
        <div className="mt-4 grid md:grid-cols-2 gap-4">
          {filtered.map((j) => (
            <Link
              key={j.id}
              to="/jobs/$jobId"
              params={{ jobId: j.id }}
              className="rounded-2xl border border-border bg-card p-5 hover:border-primary/40 hover:shadow-sm transition-all"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="font-display text-lg">{j.title}</h3>
                  <p className="text-sm text-muted-foreground flex flex-wrap items-center gap-3 mt-1">
                    <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{j.company ?? "—"}</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {[j.city, j.state, j.country].filter(Boolean).join(", ") || j.location || "Remote"}
                    </span>
                  </p>
                </div>
                {j.featured && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-primary text-xs font-medium">
                    <Sparkles className="h-3.5 w-3.5" />Featured
                  </span>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge variant="secondary">{pretty(j.work_mode)}</Badge>
                <Badge variant="secondary">{pretty(j.employment_type)}</Badge>
                {j.min_experience ? <Badge variant="outline">{j.min_experience}+ yrs</Badge> : null}
                {(j.tags ?? []).slice(0, 3).map((t) => <Badge key={t} variant="outline">{t}</Badge>)}
              </div>
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <Briefcase className="h-3.5 w-3.5" />{j.industry ?? j.type ?? "—"}
                </span>
                <span className="font-medium">{salaryLabel(j)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </PublicOrDashboard>
  );
}
