import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { ensureConversation } from "@/lib/messaging";
import { getCvSignedUrl } from "@/lib/profile";

export function ApplicantActions({ applicantId, jobId }: { applicantId: string; jobId: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();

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

  const message = async () => {
    if (!user) return;
    try {
      const c = await ensureConversation({ employerId: user.id, candidateId: applicantId, jobId });
      void navigate({ to: "/messages", search: { c } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start a conversation.");
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" className="h-8 px-2 text-xs" onClick={() => void viewCv()}>View CV</Button>
      <Button variant="outline" size="sm" className="h-8 px-2 text-xs" onClick={() => void message()}>Message</Button>
    </>
  );
}
