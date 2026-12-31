import { useEffect, useState } from "react";
import { db } from "@/lib/plans";

/** Lets the applicant choose which CV to send; the best match is preselected. */
export function CvPicker({ jobId, userId, value, onChange }: { jobId: string; userId?: string; value: string; onChange: (id: string) => void }) {
  const [cvs, setCvs] = useState<Array<{ cv_id: string; label: string; score: number }>>([]);
  useEffect(() => {
    onChange("");
    if (!userId) return;
    void db.rpc("my_cv_matches", { _job: jobId }).then(({ data }: any) => { setCvs(data ?? []); onChange(data?.[0]?.cv_id ?? ""); });
  }, [jobId, userId]);
  if (cvs.length === 0) return null;
  return (
    <label className="mt-6 grid max-w-sm gap-1 text-sm font-medium">CV to send
      <select className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={value} onChange={(e) => onChange(e.target.value)}>
        {cvs.map((c) => <option key={c.cv_id} value={c.cv_id}>{c.label}{c.score >= 2 ? " (matches this job)" : ""}</option>)}
        <option value="">My profile and profile CV</option>
      </select>
    </label>
  );
}
