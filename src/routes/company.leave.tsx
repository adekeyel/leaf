import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CalendarDays, Loader2, Plus } from "lucide-react";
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
import { fetchEmployees, humanize, type Employee } from "@/lib/workforce";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/company/leave")({
  head: () => ({
    meta: [
      { title: "Leave management — LEAF for employers" },
      { name: "description", content: "Record, review and approve employee leave requests across your global workforce." },
      { property: "og:title", content: "Leave management — LEAF" },
      { property: "og:description", content: "Approve or decline leave requests for your team on LEAF." },
    ],
  }),
  component: LeavePage,
});

type LeaveType = Database["public"]["Enums"]["leave_type"];
type RequestStatus = Database["public"]["Enums"]["request_status"];

const LEAVE_TYPES: LeaveType[] = ["annual", "sick", "maternity", "paternity", "unpaid", "compassionate", "study"];

type LeaveRow = {
  id: string;
  employee_id: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string | null;
  status: RequestStatus;
  review_note: string | null;
};

function LeavePage() {
  const { user } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [rows, setRows] = useState<LeaveRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [employeeId, setEmployeeId] = useState("");
  const [type, setType] = useState<LeaveType>("annual");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reason, setReason] = useState("");

  const load = async (uid: string) => {
    try {
      const [emp, leave] = await Promise.all([
        fetchEmployees(uid),
        supabase
          .from("leave_requests")
          .select("id,employee_id,leave_type,start_date,end_date,reason,status,review_note")
          .eq("company_id", uid)
          .order("start_date", { ascending: false }),
      ]);
      setEmployees(emp);
      setRows((leave.data ?? []) as LeaveRow[]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load leave data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (user) void load(user.id); }, [user?.id]);

  const add = async () => {
    if (!user) return;
    if (!employeeId || !start || !end) { toast.error("Select an employee and both dates."); return; }
    setSaving(true);
    const { error } = await supabase.from("leave_requests").insert({
      company_id: user.id,
      employee_id: employeeId,
      requester_id: user.id,
      leave_type: type,
      start_date: start,
      end_date: end,
      reason: reason || null,
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Leave request recorded");
    setStart(""); setEnd(""); setReason("");
    await load(user.id);
  };

  const review = async (id: string, status: RequestStatus) => {
    if (!user) return;
    const { error } = await supabase.from("leave_requests").update({ status }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(`Leave ${status}`);
    await load(user.id);
  };

  const nameOf = (id: string) => employees.find((e) => e.id === id)?.full_name ?? "Employee";

  return (
    <DashboardLayout role="company" title="Leave management" description="Track and approve time off across your workforce.">
      <div className="grid lg:grid-cols-[360px_1fr] gap-6">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <h2 className="font-display text-lg">Record leave</h2>
          <div className="space-y-2">
            <Label>Employee</Label>
            <select
              className="w-full text-sm bg-transparent border border-border rounded-lg px-3 py-2"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
            >
              <option value="">Select employee…</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Leave type</Label>
            <select
              className="w-full text-sm bg-transparent border border-border rounded-lg px-3 py-2"
              value={type}
              onChange={(e) => setType(e.target.value as LeaveType)}
            >
              {LEAVE_TYPES.map((t) => <option key={t} value={t}>{humanize(t)}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>From</Label>
              <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>To</Label>
              <Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Reason</Label>
            <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <Button variant="hero" className="w-full" disabled={saving} onClick={() => void add()}>
            {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}
            Add request
          </Button>
        </div>

        <div>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : rows.length === 0 ? (
            <EmptyState icon={CalendarDays} title="No leave requests" description="Recorded and requested time off will appear here for approval." />
          ) : (
            <div className="space-y-3">
              {rows.map((r) => (
                <div key={r.id} className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{nameOf(r.employee_id)}</p>
                      <p className="text-sm text-muted-foreground">
                        {humanize(r.leave_type)} · {new Date(r.start_date).toLocaleDateString()} → {new Date(r.end_date).toLocaleDateString()}
                      </p>
                      {r.reason && <p className="mt-1 text-sm">{r.reason}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{humanize(r.status)}</Badge>
                      {r.status === "pending" && (
                        <>
                          <Button size="sm" variant="hero" onClick={() => void review(r.id, "approved")}>Approve</Button>
                          <Button size="sm" variant="outline" onClick={() => void review(r.id, "rejected")}>Decline</Button>
                        </>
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
