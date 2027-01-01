import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/plans";

type Panel = "interview" | "offer" | null;

/** Everything an employer or admin can do with one application. */
export function ApplicantManage({ applicantId, jobId }: { applicantId: string; jobId: string }) {
  const navigate = useNavigate();
  const [panel, setPanel] = useState<Panel>(null);
  const [f, setF] = useState<Record<string, string>>({ currency: "NGN" });
  const [busy, setBusy] = useState(false);
  const box = "w-full rounded-md border border-input bg-background p-2 text-sm";

  const run = async (action: string, data: Record<string, string> = {}, done?: string) => {
    setBusy(true);
    try {
      const app = await db.from("applications").select("id").eq("applicant_id", applicantId).eq("job_id", jobId).maybeSingle();
      if (!app.data) throw new Error(app.error?.message ?? "Application not found.");
      const { data: id, error } = await db.rpc("applicant_action", { _application: app.data.id, _action: action, _data: data });
      if (error) throw new Error(error.message);
      if (done) { toast.success(done); setPanel(null); }
      if (action === "message") void navigate({ to: "/messages", search: { c: id as string } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "That did not work.");
    } finally { setBusy(false); }
  };
  const input = (k: string, label: string, type = "text", required = false) => (
    <label className="grid gap-1 text-sm">{label}<input type={type} required={required} className={box} value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
  );

  return (
    <div className="space-y-3 border-t border-border pt-4">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={busy} onClick={() => void run("stage", { stage: "shortlisted" }, "Shortlisted.")}>Shortlist</Button>
        <Button size="sm" variant="outline" onClick={() => setPanel("interview")}>Schedule interview</Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => void run("message")}>Message</Button>
        <Button size="sm" variant="outline" onClick={() => setPanel("offer")}>Send offer</Button>
        <Button size="sm" variant="hero" disabled={busy} onClick={() => window.confirm("Hire this person and add them to your staff?") && void run("hire", {}, "Hired and added to staff.")}>Hire</Button>
        <Button size="sm" variant="ghost" className="text-destructive" disabled={busy} onClick={() => window.confirm("Reject this application?") && void run("stage", { stage: "rejected" }, "Rejected.")}>Reject</Button>
      </div>
      {panel && (
        <form className="grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          if (panel === "interview") void run("interview", { ...f, scheduled_at: new Date(f.when).toISOString() }, "Interview scheduled. The applicant has been notified.");
          else void run("offer", f, "Offer sent.");
        }}>
          {panel === "interview" ? (
            <>{input("when", "Date and time", "datetime-local", true)}{input("location", "Location")}{input("meeting_url", "Meeting link", "url")}{input("notes", "Notes")}</>
          ) : (
            <>{input("salary", "Salary per month", "number")}
              <label className="grid gap-1 text-sm">Currency<select className={box} value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })}>{["NGN", "USD", "GBP", "EUR"].map((c) => <option key={c}>{c}</option>)}</select></label>
              {input("start_date", "Start date", "date")}{input("message", "Message to applicant")}</>
          )}
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" size="sm" onClick={() => setPanel(null)}>Cancel</Button><Button size="sm" variant="hero" disabled={busy}>{panel === "interview" ? "Schedule" : "Send offer"}</Button></div>
        </form>
      )}
    </div>
  );
}
