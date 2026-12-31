import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FileSignature, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/dashboard-layout";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { createOffer, fetchOffersForEmployer, withdrawOffer, type Offer } from "@/lib/offers";
import { notify } from "@/lib/notifications";
import { fetchParticipantNames } from "@/lib/messaging";
import {
  CURRENCIES, EMPLOYMENT_TYPES, PAY_FREQUENCIES, formatMoney, humanize,
  type EmploymentType, type PayFrequency,
} from "@/lib/workforce";

export const Route = createFileRoute("/company/offers")({
  head: () => ({
    meta: [
      { title: "Offers — LEAF for employers" },
      { name: "description", content: "Send job offers to shortlisted candidates and track acceptances on LEAF." },
      { property: "og:title", content: "Offers — LEAF for employers" },
      { property: "og:description", content: "Create, send and track candidate offers inside LEAF." },
    ],
  }),
  component: CompanyOffersPage,
});

type Candidate = { applicationId: string; candidateId: string; name: string; jobId: string; jobTitle: string };

function CompanyOffersPage() {
  const { user } = useAuth();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [selected, setSelected] = useState("");
  const [salary, setSalary] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [frequency, setFrequency] = useState<PayFrequency>("monthly");
  const [employment, setEmployment] = useState<EmploymentType>("full_time");
  const [startDate, setStartDate] = useState("");
  const [message, setMessage] = useState("");

  const load = async (uid: string) => {
    try {
      const [offerRows, appRows] = await Promise.all([
        fetchOffersForEmployer(uid),
        supabase
          .from("applications")
          .select("id,applicant_id,job_id,jobs!inner(id,title,employer_id)")
          .eq("jobs.employer_id", uid),
      ]);
      setOffers(offerRows);
      const rows = appRows.data ?? [];
      const names = await fetchParticipantNames(Array.from(new Set(rows.map((r) => r.applicant_id))));
      setCandidates(
        rows.map((row) => ({
          applicationId: row.id,
          candidateId: row.applicant_id,
          jobId: row.job_id,
          jobTitle: row.jobs?.title ?? "Role",
          name: names[row.applicant_id] ?? "Candidate",
        })),
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load offers");
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => { if (user) void load(user.id); }, [user?.id]);

  const send = async () => {
    if (!user) return;
    const candidate = candidates.find((c) => c.applicationId === selected);
    if (!candidate) { toast.error("Select a candidate first."); return; }
    setSaving(true);
    try {
      await createOffer({
        employerId: user.id,
        candidateId: candidate.candidateId,
        jobId: candidate.jobId,
        applicationId: candidate.applicationId,
        jobTitle: candidate.jobTitle,
        salaryAmount: salary ? Number(salary) : null,
        currency,
        payFrequency: frequency,
        employmentType: employment,
        startDate: startDate || null,
        message,
      });
      void notify({
        userId: candidate.candidateId,
        type: "offer",
        title: `You have a new offer: ${candidate.jobTitle}`,
        body: `${user.company ?? user.name} sent you an offer on LEAF.`,
        link: "/offers",
      });
      toast.success("Offer sent");
      setSalary(""); setStartDate(""); setMessage(""); setSelected("");
      await load(user.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not send offer");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout role="company" title="Offers" description="Send offers to shortlisted candidates and track responses.">
      <div className="grid lg:grid-cols-[380px_1fr] gap-6">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <h2 className="font-display text-lg">New offer</h2>
          <div className="space-y-2">
            <Label>Candidate</Label>
            <select
              className="w-full text-sm bg-transparent border border-border rounded-lg px-3 py-2"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              <option value="">Select an applicant…</option>
              {candidates.map((c) => (
                <option key={c.applicationId} value={c.applicationId}>{c.name} — {c.jobTitle}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Salary</Label>
              <Input type="number" min="0" value={salary} onChange={(e) => setSalary(e.target.value)} placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label>Currency</Label>
              <select
                className="w-full text-sm bg-transparent border border-border rounded-lg px-3 py-2"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Pay frequency</Label>
              <select
                className="w-full text-sm bg-transparent border border-border rounded-lg px-3 py-2"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as PayFrequency)}
              >
                {PAY_FREQUENCIES.map((f) => <option key={f} value={f}>{humanize(f)}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Employment type</Label>
              <select
                className="w-full text-sm bg-transparent border border-border rounded-lg px-3 py-2"
                value={employment}
                onChange={(e) => setEmployment(e.target.value as EmploymentType)}
              >
                {EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{humanize(t)}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Start date</Label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Offer message</Label>
            <Textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Terms, benefits, next steps…" />
          </div>
          <Button variant="hero" className="w-full" disabled={saving} onClick={() => void send()}>
            {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Send className="mr-1.5 h-4 w-4" />}
            Send offer
          </Button>
        </div>

        <div>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading offers…
            </div>
          ) : offers.length === 0 ? (
            <EmptyState icon={FileSignature} title="No offers sent" description="Offers you send will be tracked here with their status." />
          ) : (
            <div className="space-y-3">
              {offers.map((o) => (
                <div key={o.id} className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-lg">{o.job_title}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatMoney(o.salary_amount, o.currency)} · {humanize(o.pay_frequency)} · sent {new Date(o.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{humanize(o.status)}</Badge>
                      {o.status === "sent" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            await withdrawOffer(o.id);
                            if (user) await load(user.id);
                          }}
                        >
                          Withdraw
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
