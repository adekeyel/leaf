import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/empty-state";
import { Calendar, Loader2, PlusCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

type Interview = {
  id: string;
  scheduled_at: string;
  location: string | null;
  meeting_url: string | null;
  notes: string | null;
  status: string;
  employer_id: string;
  candidate_id: string;
  job_id: string | null;
};

export const Route = createFileRoute("/interviews")({
  head: () => ({ meta: [{ title: "Interviews — LEAF" }] }),
  component: InterviewsPage,
});

function InterviewsPage() {
  const { user } = useAuth();
  const [roles, setRoles] = useState<Record<string, { title: string; company: string }>>({});
  const role = user?.role ?? "talent";
  const [items, setItems] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [candidateEmail, setCandidateEmail] = useState("");
  const [when, setWhen] = useState("");
  const [location, setLocation] = useState("");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!user?.id) return;
    void (supabase as any).rpc("my_interview_jobs").then(({ data }: any) => setRoles(Object.fromEntries((data ?? []).map((r: any) => [r.interview_id, r]))));
    const q = supabase.from("interviews").select("*").order("scheduled_at", { ascending: true });
    const { data } = role === "company"
      ? await q.eq("employer_id", user.id)
      : await q.eq("candidate_id", user.id);
    setItems((data ?? []) as Interview[]);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [user?.id, role]);

  const scheduleInterview = async (e: FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setSaving(true);
    const { data: found } = await (supabase as any).rpc("find_applicant", { _email: candidateEmail });
    const profile = found ? { id: found as string } : null;
    if (!profile) {
      toast.error("No applicant to your jobs has that email.");
      setSaving(false);
      return;
    }
    const { error } = await supabase.from("interviews").insert({
      employer_id: user.id,
      candidate_id: profile.id,
      scheduled_at: new Date(when).toISOString(),
      location: location || null,
      meeting_url: meetingUrl || null,
      notes: notes || null,
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Interview scheduled.");
    setShowForm(false);
    setCandidateEmail(""); setWhen(""); setLocation(""); setMeetingUrl(""); setNotes("");
    await load();
  };

  return (
    <DashboardLayout
      title="Interviews"
      description={role === "company" ? "Schedule and manage upcoming interviews." : "Your upcoming interviews."}
      actions={role === "company" ? (
        <Button variant="hero" onClick={() => setShowForm((s) => !s)}>
          <PlusCircle className="mr-1.5 h-4 w-4" />{showForm ? "Cancel" : "Schedule interview"}
        </Button>
      ) : undefined}
    >
      {showForm && role === "company" && (
        <form onSubmit={scheduleInterview} className="mb-6 rounded-2xl border border-border bg-card p-6 grid md:grid-cols-2 gap-4">
          <div>
            <Label>Candidate email</Label>
            <Input className="mt-1.5" type="email" value={candidateEmail} onChange={(e) => setCandidateEmail(e.target.value)} required />
          </div>
          <div>
            <Label>Date & time</Label>
            <Input className="mt-1.5" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} required />
          </div>
          <div>
            <Label>Location</Label>
            <Input className="mt-1.5" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Office or city" />
          </div>
          <div>
            <Label>Meeting URL</Label>
            <Input className="mt-1.5" value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} placeholder="https://…" />
          </div>
          <div className="md:col-span-2">
            <Label>Notes</Label>
            <Textarea className="mt-1.5" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <Button type="submit" variant="hero" disabled={saving}>{saving ? "Scheduling…" : "Save interview"}</Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="p-8 text-center text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin mx-auto" /></div>
      ) : items.length === 0 ? (
        <EmptyState icon={Calendar} title="No interviews scheduled" description={role === "company" ? "Schedule your first interview with a candidate." : "When a company invites you, the details will appear here."} />
      ) : (
        <ul className="space-y-3">
          {items.map((i) => (
            <li key={i.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap justify-between gap-2">
                <p className="text-lg font-semibold">{roles[i.id]?.title ?? "Interview"}</p>
                <p className="text-sm font-medium text-primary">{roles[i.id]?.company}</p>
                <p className="font-display">{new Date(i.scheduled_at).toLocaleString()}</p>
                <span className="text-sm text-muted-foreground">{i.status}</span>
              </div>
              {i.location && <p className="text-sm mt-1">{i.location}</p>}
              {i.meeting_url && <a className="text-sm text-primary underline" href={i.meeting_url} target="_blank" rel="noreferrer">{i.meeting_url}</a>}
              {i.notes && <p className="text-sm text-muted-foreground mt-2">{i.notes}</p>}
            </li>
          ))}
        </ul>
      )}
    </DashboardLayout>
  );
}
