import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { fetchMyProfile } from "@/lib/profile";
import { aiWriteJobDescription } from "@/lib/ai.functions";
import { useServerFn } from "@tanstack/react-start";

export const Route = createFileRoute("/company/jobs/new")({
  head: () => ({ meta: [{ title: "Post a job — LEAF Employer" }] }),
  component: NewJob,
});

const label = (s: string) => s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

function NewJob() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [approved, setApproved] = useState<boolean | null>(null);
  const [f, setF] = useState({
    title: "", industry: "", work_mode: "onsite", employment_type: "full_time", location: "", country: "",
    salary_min: "", salary_max: "", salary_currency: "NGN", min_experience: "", education_required: "",
    description: "", responsibilities: "", requirements: "", expectations: "", benefits: "", how: "",
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  const [brief, setBrief] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const writeJd = useServerFn(aiWriteJobDescription);

  useEffect(() => {
    fetchMyProfile().then((p) => setApproved(p?.cac_status === "approved"));
  }, []);

  const generateDescription = async () => {
    if (!brief.trim()) {
      toast.error("Add a short brief first (what the role does, must-haves).");
      return;
    }
    setAiBusy(true);
    try {
      const res = await writeJd({ data: { brief, title: f.title } });
      setF((x) => ({ ...x, description: res.description }));
      toast.success("Description drafted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI failed.");
    } finally {
      setAiBusy(false);
    }
  };

  const doSubmit = async (publish: boolean) => {
    if (!user) return;
    const min = Number(f.salary_min) || null;
    const max = Number(f.salary_max) || null;
    if (min && max && max < min) { toast.error("Maximum salary is lower than the minimum."); return; }
    setSaving(true);
    const sections = [
      ["", f.description], ["Responsibilities", f.responsibilities], ["Requirements and criteria", f.requirements],
      ["What we expect", f.expectations], ["Benefits", f.benefits], ["How to apply", f.how],
    ];
    const description = sections.filter(([, text]) => text.trim())
      .map(([heading, text]) => (heading ? `${heading.toUpperCase()}\n${text.trim()}` : text.trim())).join("\n\n");
    const salary = [min, max].filter(Boolean).map((n) => n!.toLocaleString()).join(" - ");
    const { error } = await (supabase as any).from("jobs").insert({
      employer_id: user.id,
      company: user.company ?? null,
      title: f.title,
      industry: f.industry || null,
      tags: f.industry ? [f.industry] : [],
      work_mode: f.work_mode,
      employment_type: f.employment_type,
      type: label(f.employment_type),
      location: f.location,
      country: f.country || null,
      salary: salary ? `${f.salary_currency} ${salary}` : null,
      salary_min: min,
      salary_max: max,
      salary_currency: f.salary_currency,
      min_experience: f.min_experience ? Number(f.min_experience) : null,
      education_required: f.education_required || null,
      description,
      status: publish ? "published" : "draft",
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(publish ? "Job published." : "Draft saved.");
    void navigate({ to: "/company/jobs" });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void doSubmit(true);
  };

  const field = (name: string, control: React.ReactNode) => <label className="block space-y-1 text-sm font-medium">{name}{control}</label>;
  const choice = (k: keyof typeof f, options: string[]) => (
    <select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={f[k]} onChange={set(k)}>
      {options.map((o) => <option key={o} value={o}>{o ? label(o) : "Not required"}</option>)}
    </select>
  );
  const area = (k: keyof typeof f, name: string, hint: string, required = false) =>
    field(name, <Textarea rows={k === "description" ? 8 : 4} value={f[k]} onChange={set(k)} placeholder={hint} required={required} />);

  return (
    <DashboardLayout role="company" title="Post a new job" description="LEAF AI helps you craft, distribute and screen.">
      {approved === false && (
        <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 p-4 text-sm">
          Your CAC document must be approved by a LEAF admin before you can publish. You can save a draft in the meantime.
        </div>
      )}
      <form onSubmit={onSubmit} className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">{field("Job title", <Input value={f.title} onChange={set("title")} required placeholder="e.g. Customer Service Officer" />)}</div>
            {field("Work mode", choice("work_mode", ["onsite", "remote", "hybrid"]))}
            {field("Employment type", choice("employment_type", ["full_time", "part_time", "contract", "freelance", "internship", "temporary", "volunteer"]))}
            {field("Location", <Input value={f.location} onChange={set("location")} required placeholder="City, e.g. London" />)}
            {field("Country (empty if open worldwide)", <Input value={f.country} onChange={set("country")} placeholder="e.g. United Kingdom" />)}
            {field("Industry", <Input value={f.industry} onChange={set("industry")} placeholder="e.g. Banking" />)}
            {field("Minimum salary", <Input type="number" min={0} value={f.salary_min} onChange={set("salary_min")} />)}
            {field("Maximum salary", <Input type="number" min={0} value={f.salary_max} onChange={set("salary_max")} />)}
            {field("Currency", choice("salary_currency", ["NGN", "USD", "GBP", "EUR"]))}
            {field("Minimum years of experience", <Input type="number" min={0} step={1} value={f.min_experience} onChange={set("min_experience")} />)}
            {field("Education required", choice("education_required", ["", "none", "secondary", "vocational", "diploma", "bachelor", "master", "phd", "professional"]))}
          </div>
          <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
            <Label>Short brief for AI (optional)</Label>
            <Textarea rows={3} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Two sentences on the role and must-haves. AI will draft a full description." />
            <Button type="button" variant="outline" size="sm" disabled={aiBusy} onClick={generateDescription}>
              {aiBusy ? <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />Drafting…</> : <><Sparkles className="mr-1.5 h-3.5 w-3.5" />Generate with AI</>}
            </Button>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 grid gap-4">
            {area("description", "Job description", "What the role is and why it exists", true)}
            {area("responsibilities", "Responsibilities", "What the person will do, one point per line")}
            {area("requirements", "Requirements and criteria", "Skills, qualifications and must-haves")}
            {area("expectations", "What you expect", "Goals for the first months, working hours, conduct")}
            {area("benefits", "Benefits", "Pension, health cover, leave, training")}
            {area("how", "How to apply (optional)", "Anything extra applicants should know")}
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-border bg-gradient-to-br from-leaf-mint/40 via-card to-accent/10 p-6">
            <div className="flex items-center gap-2 text-sm text-primary"><Sparkles className="h-4 w-4" />AI assistance</div>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>· Auto-drafted job descriptions from a short brief</li>
              <li>· AI shortlist for every application</li>
              <li>· Match scores for talent viewing the role</li>
            </ul>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1" disabled={saving} onClick={() => void doSubmit(false)}>Save draft</Button>
            <Button type="submit" variant="hero" className="flex-1" disabled={saving || approved === false}>{saving ? "Saving…" : "Publish"}</Button>
          </div>
        </aside>
      </form>
    </DashboardLayout>
  );
}
