import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/plans";

// Written sections are stored together in the description, each under its heading
const SECTIONS = [
  ["description", "Job description", ""], ["responsibilities", "Responsibilities", "RESPONSIBILITIES"],
  ["requirements", "Requirements and criteria", "REQUIREMENTS AND CRITERIA"], ["expectations", "What you expect", "WHAT WE EXPECT"],
  ["benefits", "Benefits", "BENEFITS"], ["how", "How to apply", "HOW TO APPLY"],
] as const;
const CHOICES: Record<string, string[]> = {
  work_mode: ["onsite", "remote", "hybrid"],
  employment_type: ["full_time", "part_time", "contract", "freelance", "internship", "temporary", "volunteer"],
  salary_currency: ["NGN", "USD", "GBP", "EUR"],
  education_required: ["", "none", "secondary", "vocational", "diploma", "bachelor", "master", "phd", "professional"],
  status: ["published", "draft", "closed"],
};
const label = (s: string) => s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

function toForm(job: Record<string, any> | null): Record<string, any> {
  const f: Record<string, any> = {
    title: "", company: "", industry: "", location: "", country: "", salary_min: "", salary_max: "", min_experience: "",
    work_mode: "onsite", employment_type: "full_time", salary_currency: "NGN", education_required: "", status: "published", on_careers: false,
  };
  Object.keys(f).forEach((k) => { if (job?.[k] != null) f[k] = job[k]; });
  SECTIONS.forEach(([k]) => (f[k] = ""));
  let current = "description";
  for (const line of String(job?.description ?? "").split("\n")) {
    const heading = SECTIONS.find(([, , h]) => h && h === line.trim());
    if (heading) current = heading[0];
    else f[current] += `${line}\n`;
  }
  SECTIONS.forEach(([k]) => (f[k] = f[k].trim()));
  return f;
}

export function AdminJobs({ onChange, mine: own = false, forCompany }: { onChange: () => void; mine?: boolean; forCompany?: { id: string; name: string } }) {
  // forCompany: a recruiter working for that company
  const mine = own || !!forCompany;
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Array<Record<string, any>>>([]);
  const [editing, setEditing] = useState<{ job: Record<string, any> | null } | null>(null);
  const [f, setF] = useState(toForm(null));
  const [busy, setBusy] = useState(false);

  const load = async () => {
    let query = db.from("jobs").select("*").order("created_at", { ascending: false });
    if (mine) query = query.eq("employer_id", forCompany?.id ?? user?.id);
    const { data, error } = await query;
    if (error) toast.error(error.message);
    setJobs(data ?? []);
  };
  useEffect(() => { if (user?.id) void load(); }, [user?.id, forCompany?.id]);
  const open = (job: Record<string, any> | null) => { setF(toForm(job)); setEditing({ job }); };
  const done = () => { setEditing(null); void load(); onChange(); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const min = Number(f.salary_min) || null;
    const max = Number(f.salary_max) || null;
    if (min && max && max < min) return toast.error("Maximum salary is lower than the minimum.");
    const salary = [min, max].filter(Boolean).map((n) => n!.toLocaleString()).join(" - ");
    const job = editing!.job;
    const row = {
      title: f.title, company: forCompany?.name ?? f.company, location: f.location, country: f.country || null, industry: f.industry || null,
      tags: f.industry ? [f.industry] : [],
      work_mode: f.work_mode, employment_type: f.employment_type, type: label(f.employment_type),
      salary: salary ? `${f.salary_currency} ${salary}` : job?.salary_min || job?.salary_max ? null : (job?.salary ?? null),
      salary_min: min, salary_max: max, salary_currency: f.salary_currency,
      min_experience: f.min_experience === "" ? null : Number(f.min_experience),
      education_required: f.education_required || null,
      description: SECTIONS.filter(([k]) => f[k].trim()).map(([k, , h]) => (h ? `${h}\n${f[k].trim()}` : f[k].trim())).join("\n\n"),
      status: f.status, ...(mine ? {} : { on_careers: f.on_careers }),
    };
    setBusy(true);
    const { error } = job ? await db.from("jobs").update(row).eq("id", job.id) : await db.from("jobs").insert({ ...row, employer_id: forCompany?.id ?? user?.id });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Job saved."); done();
  };
  const remove = async (job: Record<string, any>) => {
    if (!window.confirm(`Delete "${job.title}" and its applications? This cannot be undone.`)) return;
    const { error } = await db.from("jobs").delete().eq("id", job.id);
    if (error) toast.error(error.message); else done();
  };

  const box = "w-full rounded-md border border-input bg-background p-2 text-sm font-normal";
  const set = (k: string, v: unknown) => setF((x) => ({ ...x, [k]: v }));
  const field = (k: string, name: string, type = "text", required = false) => (
    <label className="grid gap-1 text-sm font-medium">{name}
      {CHOICES[k] ? <select className={box} value={f[k]} onChange={(e) => set(k, e.target.value)}>{CHOICES[k].map((o) => <option key={o} value={o}>{o ? label(o) : "Not required"}</option>)}</select>
        : <input className={box} type={type} min={type === "number" ? 0 : undefined} required={required} value={f[k]} onChange={(e) => set(k, e.target.value)} />}
    </label>
  );

  return (
    <div className="space-y-4">
      {(!mine || forCompany) && <Button variant="hero" onClick={() => open(null)}>New job{forCompany ? ` for ${forCompany.name}` : ""}</Button>}
      {editing && (
        <form onSubmit={save} className="grid gap-4 rounded-xl border border-border bg-card p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {field("title", "Job title", "text", true)}{!mine && field("company", "Company", "text", true)}
            {field("work_mode", "Work mode")}{field("employment_type", "Employment type")}
            {field("location", "Location", "text", true)}{field("country", "Country (leave empty if open worldwide)")}{field("industry", "Industry")}
            {field("salary_min", "Minimum salary", "number")}{field("salary_max", "Maximum salary", "number")}
            {field("salary_currency", "Currency")}{field("min_experience", "Minimum years of experience", "number")}
            {field("education_required", "Education required")}{field("status", "Status")}
          </div>
          {SECTIONS.map(([k, name]) => (
            <label key={k} className="grid gap-1 text-sm font-medium">{name}
              <textarea className={box} rows={k === "description" ? 8 : 4} required={k === "description"} value={f[k]} onChange={(e) => set(k, e.target.value)} />
            </label>
          ))}
          {!mine && <label className="flex gap-2 text-sm"><input type="checkbox" checked={f.on_careers} onChange={(e) => set("on_careers", e.target.checked)} />Show on careers page (LEAF’s own openings)</label>}
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button><Button variant="hero" disabled={busy}>Save job</Button></div>
        </form>
      )}
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {jobs.map((j) => (
          <li key={j.id} className="flex items-center gap-3 px-4 py-3 text-sm">
            <div className="min-w-0 flex-1"><p className="truncate font-medium">{j.title}</p><p className="text-xs text-muted-foreground">{[j.company, j.location, j.status, j.on_careers && "Careers page"].filter(Boolean).join(" · ")}</p></div>
            <Button size="sm" variant="ghost" onClick={() => open(j)}>Edit</Button>
            {!forCompany && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => void remove(j)}>Delete</Button>}
          </li>
        ))}
      </ul>
    </div>
  );
}
