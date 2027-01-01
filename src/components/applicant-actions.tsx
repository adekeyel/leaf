import { useState } from "react";
import { ApplicantManage } from "@/components/applicant-manage";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getCvSignedUrl } from "@/lib/profile";

export function ApplicantActions({ applicantId, jobId }: { applicantId: string; jobId: string }) {
  const [open, setOpen] = useState(false);

  const viewCv = async () => {
    const tab = window.open("", "_blank"); // opened now so it isn't blocked as a popup
    // The CV that was sent with this application
    const { data } = await (supabase as any).from("applications").select("cv_snapshot").eq("applicant_id", applicantId).eq("job_id", jobId).maybeSingle();
    const path = data?.cv_snapshot?.path;
    const url = path ? await getCvSignedUrl(path) : null;
    if (url && tab) tab.location.href = url;
    else {
      tab?.close();
      toast.error(url ? "Allow popups to view the CV." : "No CV available for this applicant.");
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" className="h-8 px-2 text-xs" onClick={() => void viewCv()}>View CV</Button>
      <Button variant="hero" size="sm" className="h-8 px-2 text-xs" onClick={() => setOpen(true)}>Manage</Button>
      {open && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={() => setOpen(false)}>
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-card p-6 text-left" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-3 text-xl">Manage applicant</h2>
            <ApplicantManage applicantId={applicantId} jobId={jobId} />
            <Button variant="ghost" className="mt-3" onClick={() => setOpen(false)}>Close</Button>
          </div>
        </div>
      )}
    </>
  );
}
