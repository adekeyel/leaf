import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { aiParseCvFile } from "@/lib/ai.functions";
import { useAuth } from "@/lib/auth";
import { readCvFile } from "@/lib/cv-autofill";
import { db } from "@/lib/plans";
import { getCvSignedUrl } from "@/lib/profile";

export const Route = createFileRoute("/cvs")({ component: MyCvs });

function MyCvs() {
  const { user } = useAuth();
  const parse = useServerFn(aiParseCvFile);
  const [cvs, setCvs] = useState<Array<Record<string, any>>>([]);
  const [free, setFree] = useState(true);
  const [profileCv, setProfileCv] = useState<{ cv_url: string; cv_filename: string | null } | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    void db.from("profiles").select("cv_url,cv_filename").eq("id", user!.id).maybeSingle().then(({ data }: any) => setProfileCv(data?.cv_url ? data : null));
    const [list, me] = await Promise.all([
      db.from("applicant_cvs").select("*").order("created_at"),
      db.rpc("my_features"),
    ]);
    if (list.error) toast.error(list.error.message);
    setCvs(list.data ?? []);
    setFree(!me.data?.includes("multi_cv"));
  };
  useEffect(() => { if (user?.id) void load(); }, [user?.id]);

  const add = async (file?: File) => {
    if (!file || !user) return;
    setBusy(true);
    try {
      const cv = await parse({ data: await readCvFile(file) });
      const path = `${user.id}/cv-${Date.now()}.${file.name.split(".").pop()}`;
      const up = await supabase.storage.from("cvs").upload(path, file);
      if (up.error) throw up.error;
      const { error } = await db.from("applicant_cvs").insert({
        user_id: user.id, path, label: name.trim().slice(0, 80) || file.name.slice(0, 80),
        headline: cv.headline || null, bio: cv.bio || null, skills: cv.skills ?? [],
        years_experience: cv.years_experience ? Math.round(cv.years_experience) : null, recent_employer: cv.recent_employer || null,
      });
      if (error) throw new Error(error.message);
      setName(""); toast.success("CV added. We will tell you when a job matches it."); await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "The CV could not be added.");
    } finally { setBusy(false); }
  };
  const remove = async (id: string) => {
    if (!window.confirm("Remove this CV? Applications already sent keep their copy.")) return;
    const { error } = await db.from("applicant_cvs").delete().eq("id", id);
    if (error) toast.error(error.message); else void load();
  };
  const view = async (path: string) => {
    const tab = window.open("", "_blank");
    const url = await getCvSignedUrl(path);
    if (url && tab) tab.location.href = url; else tab?.close();
  };
  const cap = free ? 1 : 3;

  return (
    <DashboardLayout role="talent" title="My CVs" description={`Keep up to ${cap} CV${cap > 1 ? "s" : ""}, one for each kind of role.`}>
      {free && <p className="mb-4 text-sm"><Link to="/upgrade" className="text-primary">Upgrade to Premium</Link> to keep three CVs and get match alerts.</p>}
      {cvs.length < cap && (
        <div className="mb-6 grid max-w-xl gap-3 rounded-2xl border border-border bg-card p-5">
          <Input value={name} onChange={(e) => setName(e.target.value)} aria-label="CV name" placeholder="Name this CV, e.g. Customer service" />
          <input type="file" accept=".pdf,.docx" aria-label="CV file" disabled={busy} onChange={(e) => { void add(e.target.files?.[0]); e.target.value = ""; }} />
          {busy && <p className="text-sm text-muted-foreground">Reading your CV…</p>}
        </div>
      )}
      {profileCv && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5">
          <div><h2 className="text-lg">CV on your profile</h2><p className="text-sm text-muted-foreground">{profileCv.cv_filename ?? "Uploaded CV"}. Sent when you apply without choosing another.</p></div>
          <Button size="sm" variant="outline" onClick={() => void view(profileCv.cv_url)}>View</Button>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        {cvs.map((c) => (
          <div key={c.id} className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-lg">{c.label}</h2>
            <p className="text-sm text-muted-foreground">{c.headline}</p>
            <p className="mt-2 text-xs">{c.skills.join(" · ")}</p>
            <div className="mt-4 flex gap-2"><Button size="sm" variant="outline" onClick={() => void view(c.path)}>View</Button><Button size="sm" variant="ghost" className="text-destructive" onClick={() => void remove(c.id)}>Remove</Button></div>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}
