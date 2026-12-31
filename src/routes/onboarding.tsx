import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Leaf, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { RequireAuth, useAuth } from "@/lib/auth";
import { fetchMyProfile, updateMyProfile } from "@/lib/profile";

export const Route = createFileRoute("/onboarding")({
  head: () => ({ meta: [{ title: "Welcome to LEAF" }] }),
  component: () => (
    <RequireAuth role="talent">
      <Onboarding />
    </RequireAuth>
  ),
});

const steps = ["Basics", "Experience", "Preferences", "AI Profile"];
const OPEN_TO = ["Full-time", "Contract", "Part-time", "Freelance"] as const;

function splitName(name: string) {
  const parts = name.trim().split(/\s+/);
  return { first: parts[0] ?? "", last: parts.slice(1).join(" ") };
}

type Form = {
  firstName: string;
  lastName: string;
  headline: string;
  yearsExperience: string;
  skills: string;
  recentEmployer: string;
  location: string;
  salaryExpectation: string;
  openTo: string;
};

function Onboarding() {
  const navigate = useNavigate();
  const { user, refresh } = useAuth();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Form>(() => {
    const { first, last } = splitName(user?.name ?? "");
    return {
      firstName: first,
      lastName: last,
      headline: "",
      yearsExperience: "",
      skills: "",
      recentEmployer: "",
      location: "",
      salaryExpectation: "",
      openTo: "",
    };
  });

  useEffect(() => {
    void fetchMyProfile().then((p) => {
      if (!p) return;
      const { first, last } = splitName(p.full_name ?? user?.name ?? "");
      setForm((f) => ({
        ...f,
        firstName: f.firstName || first,
        lastName: f.lastName || last,
        headline: p.headline ?? f.headline,
        yearsExperience: p.years_experience?.toString() ?? f.yearsExperience,
        skills: (p.skills ?? []).join(", ") || f.skills,
        recentEmployer: p.recent_employer ?? f.recentEmployer,
        location: p.location ?? f.location,
        salaryExpectation: p.salary_expectation ?? f.salaryExpectation,
        openTo: p.open_to ?? f.openTo,
      }));
    });
  }, [user?.name]);

  const openToSet = new Set(
    form.openTo.split(",").map((s: string) => s.trim()).filter(Boolean),
  );

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const toggleOpenTo = (label: string) => {
    if (openToSet.has(label)) openToSet.delete(label);
    else openToSet.add(label);
    set("openTo", Array.from(openToSet).join(", "));
  };

  const persist = async () => {
    const fullName = [form.firstName, form.lastName].filter(Boolean).join(" ").trim();
    const years = parseInt(form.yearsExperience, 10);
    await updateMyProfile({
      full_name: fullName || null,
      headline: form.headline || null,
      years_experience: Number.isFinite(years) ? years : null,
      skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
      recent_employer: form.recentEmployer || null,
      location: form.location || null,
      salary_expectation: form.salaryExpectation || null,
      open_to: form.openTo || null,
    });
  };

  const next = async () => {
    setSaving(true);
    try {
      await persist();
      if (step === steps.length - 1) {
        await refresh();
        void navigate({ to: "/dashboard" });
      } else {
        setStep(step + 1);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-leaf-mint/40 via-background to-accent/15 grid place-items-center p-4">
      <div className="w-full max-w-2xl rounded-3xl border border-border bg-card p-8 lg:p-10">
        <Link to="/" className="flex items-center gap-2 font-display text-lg font-semibold">
          <span className="grid place-items-center h-8 w-8 rounded-lg gradient-leaf text-primary-foreground"><Leaf className="h-4 w-4" /></span>
          LEAF
        </Link>

        <div className="mt-6">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Step {step + 1} of {steps.length}</span>
            <span>{steps[step]}</span>
          </div>
          <Progress value={((step + 1) / steps.length) * 100} className="mt-2" />
        </div>

        <div className="mt-8 min-h-[260px]">
          {step === 0 && (
            <div className="space-y-4">
              <h1 className="text-2xl">Let's set up your profile</h1>
              <div className="grid sm:grid-cols-2 gap-4">
                <div><Label>First name</Label><Input className="mt-1.5" value={form.firstName} onChange={(e) => set("firstName", e.target.value)} /></div>
                <div><Label>Last name</Label><Input className="mt-1.5" value={form.lastName} onChange={(e) => set("lastName", e.target.value)} /></div>
                <div className="sm:col-span-2"><Label>Headline</Label><Input className="mt-1.5" placeholder="Senior Frontend Engineer" value={form.headline} onChange={(e) => set("headline", e.target.value)} /></div>
              </div>
            </div>
          )}
          {step === 1 && (
            <div className="space-y-4">
              <h1 className="text-2xl">Your experience</h1>
              <div><Label>Years of experience</Label><Input className="mt-1.5" type="number" value={form.yearsExperience} onChange={(e) => set("yearsExperience", e.target.value)} /></div>
              <div><Label>Top skills (comma separated)</Label><Input className="mt-1.5" placeholder="React, TypeScript, Node" value={form.skills} onChange={(e) => set("skills", e.target.value)} /></div>
              <div><Label>Most recent employer</Label><Input className="mt-1.5" value={form.recentEmployer} onChange={(e) => set("recentEmployer", e.target.value)} /></div>
            </div>
          )}
          {step === 2 && (
            <div className="space-y-4">
              <h1 className="text-2xl">What are you looking for?</h1>
              <div className="grid sm:grid-cols-2 gap-4">
                <div><Label>Preferred location</Label><Input className="mt-1.5" placeholder="Remote · EU" value={form.location} onChange={(e) => set("location", e.target.value)} /></div>
                <div><Label>Salary expectation</Label><Input className="mt-1.5" placeholder="€100k+" value={form.salaryExpectation} onChange={(e) => set("salaryExpectation", e.target.value)} /></div>
              </div>
              <div>
                <Label>Open to</Label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {OPEN_TO.map((t) => {
                    const active = openToSet.has(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => toggleOpenTo(t)}
                        className={`px-3 py-1.5 rounded-full border text-sm transition-colors ${active ? "border-primary bg-leaf-mint/40 text-primary" : "border-border hover:border-primary"}`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="text-center py-6">
              <div className="grid place-items-center h-14 w-14 rounded-full gradient-leaf text-primary-foreground mx-auto"><CheckCircle2 className="h-7 w-7" /></div>
              <h1 className="mt-4 text-2xl">Your profile is ready</h1>
              <p className="mt-2 text-muted-foreground">Nice work. You can always refine details on your profile page.</p>
            </div>
          )}
        </div>

        <div className="mt-8 flex items-center justify-between">
          <Button variant="ghost" disabled={step === 0 || saving} onClick={() => setStep(step - 1)}>Back</Button>
          <Button variant="hero" onClick={next} disabled={saving}>
            {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving…</> : step === steps.length - 1 ? "Go to dashboard" : "Continue"}
          </Button>
        </div>
      </div>
    </div>
  );
}
