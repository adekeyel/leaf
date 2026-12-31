import { useServerFn } from "@tanstack/react-start";
import { aiParseCvFile } from "@/lib/ai.functions";
import { readCvFile } from "@/lib/cv-autofill";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Upload, Briefcase, Tag, Loader2, FileText } from "lucide-react";
import { RequireAuth, useAuth } from "@/lib/auth";
import { EmptyState } from "@/components/empty-state";
import {
  fetchMyProfile,
  updateMyProfile,
  uploadCv,
  uploadAvatar,
  getCvSignedUrl,
} from "@/lib/profile";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "My profile — LEAF" }] }),
  component: () => (
    <RequireAuth>
      <ProfilePage />
    </RequireAuth>
  ),
});

type FormState = {
  fullName: string;
  headline: string;
  phone: string;
  location: string;
  openTo: string;
  bio: string;
  skills: string;
  yearsExperience: string;
  recentEmployer: string;
  salaryExpectation: string;
  profileStatus: string;
};

const EMPTY: FormState = {
  fullName: "",
  headline: "",
  phone: "",
  location: "",
  openTo: "",
  bio: "",
  skills: "",
  yearsExperience: "",
  recentEmployer: "",
  salaryExpectation: "",
  profileStatus: "",
};

function ProfilePage() {
  const { user, refresh, updateUser } = useAuth();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [readingCv, setReadingCv] = useState(false);
  const parseCv = useServerFn(aiParseCvFile);
  const [cvFilename, setCvFilename] = useState<string>("");
  const [cvUrl, setCvUrl] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const cvInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetchMyProfile()
      .then(async (p) => {
        if (cancelled || !p) return;
        setForm({
          fullName: p.full_name ?? "",
          headline: p.headline ?? "",
          phone: p.phone ?? "",
          location: p.location ?? "",
          openTo: p.open_to ?? "",
          bio: p.bio ?? "",
          skills: (p.skills ?? []).join(", "),
          yearsExperience: p.years_experience?.toString() ?? "",
          recentEmployer: p.recent_employer ?? "",
          salaryExpectation: p.salary_expectation ?? "",
          profileStatus: p.profile_status ?? "",
        });
        setCvFilename(p.cv_filename ?? "");
        if (p.cv_url) {
          const url = await getCvSignedUrl(p.cv_url);
          if (!cancelled) setCvUrl(url);
        }
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load profile"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const years = parseInt(form.yearsExperience, 10);
      const saved = await updateMyProfile({
        full_name: form.fullName || null,
        headline: form.headline || null,
        phone: form.phone || null,
        location: form.location || null,
        open_to: form.openTo || null,
        bio: form.bio || null,
        skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
        years_experience: Number.isFinite(years) ? years : null,
        recent_employer: form.recentEmployer || null,
        salary_expectation: form.salaryExpectation || null,
        profile_status: form.profileStatus || null,
      });
      // Re-seed the form from the persisted row so what you see is what's stored.
      setForm({
        fullName: saved.full_name ?? "",
        headline: saved.headline ?? "",
        phone: saved.phone ?? "",
        location: saved.location ?? "",
        openTo: saved.open_to ?? "",
        bio: saved.bio ?? "",
        skills: (saved.skills ?? []).join(", "),
        yearsExperience: saved.years_experience?.toString() ?? "",
        recentEmployer: saved.recent_employer ?? "",
        salaryExpectation: saved.salary_expectation ?? "",
        profileStatus: saved.profile_status ?? "",
      });
      await refresh();
      toast.success("Profile saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };


  const onAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const url = await uploadAvatar(file);
      updateUser({ avatarUrl: url });
      toast.success("Photo updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingAvatar(false);
    }
  };

  // A new CV replaces the old CV's details and saves them, so employers never see a mix of the two.
  const fillFromCv = async (file: File) => {
    setReadingCv(true);
    try {
      const cv = await parseCv({ data: await readCvFile(file) });
      if (!cv.headline && !cv.bio && !cv.skills?.length) throw new Error("No details could be read from this file.");
      const saved = await updateMyProfile({
        headline: cv.headline || null,
        bio: cv.bio || null,
        skills: cv.skills ?? [],
        years_experience: cv.years_experience ? Math.round(cv.years_experience) : null,
        recent_employer: cv.recent_employer || null,
        // Contact details are only replaced when the new CV has them
        ...(cv.full_name ? { full_name: cv.full_name } : {}),
        ...(cv.phone ? { phone: cv.phone } : {}),
        ...(cv.location ? { location: cv.location } : {}),
      });
      setForm((f) => ({
        ...f,
        fullName: saved.full_name ?? "",
        phone: saved.phone ?? "",
        location: saved.location ?? "",
        headline: saved.headline ?? "",
        bio: saved.bio ?? "",
        skills: (saved.skills ?? []).join(", "),
        yearsExperience: saved.years_experience?.toString() ?? "",
        recentEmployer: saved.recent_employer ?? "",
      }));
      await refresh();
      toast.success("Profile updated and saved from your new CV. Please check the details.");
    } catch (err) {
      toast.error(`CV saved, but your profile still shows your earlier details. Edit and save them, or try again. ${err instanceof Error ? err.message : ""}`, { duration: 12000 });
    } finally {
      setReadingCv(false);
    }
  };

  const onCvPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingCv(true);
    try {
      const { path, filename } = await uploadCv(file);
      setCvFilename(filename);
      const url = await getCvSignedUrl(path);
      setCvUrl(url);
      toast.success(`CV uploaded: ${filename}`);
      await fillFromCv(file);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "CV upload failed");
    } finally {
      setUploadingCv(false);
    }
  };

  const skillsList = form.skills.split(",").map((s) => s.trim()).filter(Boolean);

  return (
    <DashboardLayout
      role={user?.role ?? "talent"}
      title="My profile"
      description="Your living CV — read by humans and AI."
      actions={
        <Button type="submit" form="profile-form" variant="hero" disabled={saving || loading}>
          {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving…</> : "Save changes"}
        </Button>
      }
    >
      <form id="profile-form" onSubmit={onSubmit} className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card title="Personal details">
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="Full name">
                <Input value={form.fullName} onChange={(e) => set("fullName", e.target.value)} placeholder="Your full name" />
              </Field>
              <Field label="Headline">
                <Input value={form.headline} onChange={(e) => set("headline", e.target.value)} placeholder="e.g. Senior Frontend Engineer" />
              </Field>
              <Field label="Email">
                <Input type="email" value={user?.email ?? ""} readOnly />
              </Field>
              <Field label="Phone">
                <Input type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+00 000 000 000" />
              </Field>
              <Field label="Location">
                <Input value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="City, Country" />
              </Field>
              <Field label="Open to">
                <Input value={form.openTo} onChange={(e) => set("openTo", e.target.value)} placeholder="Remote · Hybrid · On-site" />
              </Field>
            </div>
            <Field label="Bio" className="mt-4">
              <Textarea rows={4} value={form.bio} onChange={(e) => set("bio", e.target.value)} placeholder="Tell recruiters about your experience, focus areas and what you're looking for." />
            </Field>
          </Card>

          <Card title="Experience">
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="Years of experience">
                <Input type="number" min="0" value={form.yearsExperience} onChange={(e) => set("yearsExperience", e.target.value)} placeholder="e.g. 5" />
              </Field>
              <Field label="Most recent employer">
                <Input value={form.recentEmployer} onChange={(e) => set("recentEmployer", e.target.value)} placeholder="Company name" />
              </Field>
            </div>
            {!form.recentEmployer && !form.yearsExperience && (
              <EmptyState icon={Briefcase} title="Add your experience" description="Help recruiters see your background at a glance." className="border-0 bg-transparent p-6 mt-2" />
            )}
          </Card>

          <Card title="Skills">
            {skillsList.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {skillsList.map((s) => (
                  <span key={s} className="px-3 py-1 rounded-full bg-leaf-mint/40 text-sm text-primary">{s}</span>
                ))}
              </div>
            ) : (
              <EmptyState icon={Tag} title="No skills added yet" description="List technologies, tools and disciplines you're strongest in." className="border-0 bg-transparent p-6" />
            )}
            <Field label="Update skills (comma separated)" className="mt-4">
              <Input value={form.skills} onChange={(e) => set("skills", e.target.value)} placeholder="React, TypeScript, Node" />
            </Field>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card title="Profile photo">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-leaf-mint/40 overflow-hidden grid place-items-center text-primary font-semibold">
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                ) : (
                  (form.fullName || user?.email || "U").slice(0, 1).toUpperCase()
                )}
              </div>
              <div className="flex-1">
                <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={onAvatarPick} />
                <Button type="button" variant="outline" size="sm" disabled={uploadingAvatar} onClick={() => avatarInputRef.current?.click()}>
                  {uploadingAvatar ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Uploading…</> : "Upload photo"}
                </Button>
                <p className="text-xs text-muted-foreground mt-2">PNG or JPG, up to 5MB.</p>
              </div>
            </div>
          </Card>

          <Card title="CV & documents">
            <input ref={cvInputRef} type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={onCvPick} />
            <div className="rounded-xl border-2 border-dashed border-border p-6 text-center">
              <Upload className="h-6 w-6 mx-auto text-muted-foreground" />
              <p className="mt-2 text-sm font-medium">{cvFilename ? "Replace your CV" : "Attach your CV"}</p>
              <p className="text-xs text-muted-foreground">PDF or DOCX, up to 10MB.</p>
              <Button type="button" variant="outline" size="sm" className="mt-3" disabled={uploadingCv || readingCv} onClick={() => cvInputRef.current?.click()}>
                {readingCv ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Reading CV…</> : uploadingCv ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Uploading…</> : "Choose file"}
              </Button>
            </div>
            {cvFilename && (
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-muted-foreground"><FileText className="h-4 w-4" />{cvFilename}</span>
                {cvUrl && <a href={cvUrl} target="_blank" rel="noopener noreferrer" className="text-primary font-medium">View</a>}
              </div>
            )}
          </Card>

          <Card title="Visibility">
            <Field label="Profile status">
              <Input value={form.profileStatus} onChange={(e) => set("profileStatus", e.target.value)} placeholder="e.g. Open to offers" />
            </Field>
            <Field label="Salary expectation" className="mt-4">
              <Input value={form.salaryExpectation} onChange={(e) => set("salaryExpectation", e.target.value)} placeholder="e.g. €80k+" />
            </Field>
          </Card>
        </aside>
      </form>
    </DashboardLayout>
  );
}

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-display font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}
