import { useState } from "react";
import { toast } from "sonner";
import { ApplicantManage } from "@/components/applicant-manage";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/plans";
import { getCvSignedUrl } from "@/lib/profile";

export function AdminApplicant({ applicantId, jobId, coverNote, sent }: { applicantId: string; jobId: string; coverNote?: string | null; sent?: Record<string, any> | null }) {
  const [p, setP] = useState<Record<string, any> | null>(null);
  const [cvUrl, setCvUrl] = useState<string | null>(null);

  const open = async () => {
    const { data, error } = await db.from("profiles").select("*").eq("id", applicantId).maybeSingle();
    if (error || !data) return toast.error(error?.message ?? "Profile not found.");
    const shown = sent ? { ...sent, cv_url: sent.path } : data;
    setCvUrl(shown.cv_url ? await getCvSignedUrl(shown.cv_url) : null);
    setP(shown);
  };
  const details: Array<[string, unknown]> = p ? [
    ["Email", p.email], ["Phone", p.phone], ["Location", p.location], ["Headline", p.headline],
    ["Experience", p.years_experience ? `${p.years_experience} years` : null], ["Recent employer", p.recent_employer],
    ["Skills", p.skills?.join(", ")], ["Skills matching this job", p.matched_skills?.join(", ")], ["CV sent", p.cv_label], ["About", p.bio], ["Cover note", coverNote],
  ] : [];

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => void open()}>View details</Button>
      {p && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={() => setP(null)}>
          <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-card p-6 text-left whitespace-normal" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl">{p.full_name || p.email}</h2>
            <dl className="mt-4 space-y-3 text-sm">
              {details.map(([label, value]) => (
                <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="whitespace-pre-wrap">{String(value || "Not provided")}</dd></div>
              ))}
            </dl>
            <div className="mt-4"><ApplicantManage applicantId={applicantId} jobId={jobId} /></div>
            <div className="mt-6 flex items-center justify-between gap-2">
              {cvUrl ? <Button asChild variant="hero"><a href={cvUrl} target="_blank" rel="noreferrer">View CV</a></Button>
                : <span className="text-sm text-muted-foreground">{p.cv_url ? "The CV could not be opened." : "No CV uploaded."}</span>}
              <Button variant="ghost" onClick={() => setP(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
