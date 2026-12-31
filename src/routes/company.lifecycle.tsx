import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { History, Loader2, Plus } from "lucide-react";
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
import { fetchEmployees, humanize, EMPLOYEE_STATUSES, type Employee, type EmployeeStatus } from "@/lib/workforce";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/company/lifecycle")({
  head: () => ({
    meta: [
      { title: "Employee lifecycle — LEAF for employers" },
      { name: "description", content: "Log promotions, transfers, probation changes, reviews, resignations and exits for every employee." },
      { property: "og:title", content: "Employee lifecycle — LEAF" },
      { property: "og:description", content: "Track the full employment lifecycle of your team on LEAF." },
    ],
  }),
  component: LifecyclePage,
});

type EventType = Database["public"]["Enums"]["lifecycle_event_type"];

const EVENT_TYPES: EventType[] = [
  "promotion", "transfer", "probation_update", "disciplinary",
  "performance_review", "contract_change", "resignation", "termination", "exit_interview",
];

type EventRow = {
  id: string;
  employee_id: string;
  event_type: EventType;
  effective_date: string;
  title: string | null;
  notes: string | null;
  rating: number | null;
};

function LifecyclePage() {
  const { user } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [employeeId, setEmployeeId] = useState("");
  const [eventType, setEventType] = useState<EventType>("promotion");
  const [date, setDate] = useState("");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [rating, setRating] = useState("");

  const load = async (uid: string) => {
    try {
      const [emp, ev] = await Promise.all([
        fetchEmployees(uid),
        supabase
          .from("employee_events")
          .select("id,employee_id,event_type,effective_date,title,notes,rating")
          .eq("company_id", uid)
          .order("effective_date", { ascending: false }),
      ]);
      setEmployees(emp);
      setEvents((ev.data ?? []) as EventRow[]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load lifecycle data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (user) void load(user.id); }, [user?.id]);

  const add = async () => {
    if (!user) return;
    if (!employeeId) { toast.error("Select an employee."); return; }
    setSaving(true);
    const { error } = await supabase.from("employee_events").insert({
      company_id: user.id,
      employee_id: employeeId,
      event_type: eventType,
      effective_date: date || new Date().toISOString().slice(0, 10),
      title: title || null,
      notes: notes || null,
      rating: rating ? Number(rating) : null,
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Lifecycle event logged");
    setTitle(""); setNotes(""); setRating("");
    await load(user.id);
  };

  const changeStatus = async (employee: Employee, status: EmployeeStatus) => {
    if (!user) return;
    const { error } = await supabase.from("employees").update({ status }).eq("id", employee.id);
    if (error) { toast.error(error.message); return; }
    toast.success(`${employee.full_name} is now ${humanize(status)}`);
    await load(user.id);
  };

  const nameOf = (id: string) => employees.find((e) => e.id === id)?.full_name ?? "Employee";

  return (
    <DashboardLayout
      role="company"
      title="Employee lifecycle"
      description="Promotions, transfers, probation, reviews, discipline and exits — all on record."
    >
      <div className="grid lg:grid-cols-[360px_1fr] gap-6">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <h2 className="font-display text-lg">Log an event</h2>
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
            <Label>Event type</Label>
            <select
              className="w-full text-sm bg-transparent border border-border rounded-lg px-3 py-2"
              value={eventType}
              onChange={(e) => setEventType(e.target.value as EventType)}
            >
              {EVENT_TYPES.map((t) => <option key={t} value={t}>{humanize(t)}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Effective date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Rating (1–5)</Label>
              <Input type="number" min="1" max="5" value={rating} onChange={(e) => setRating(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Promoted to Senior Engineer" />
          </div>
          <div className="space-y-2">
            <Label>Notes</Label>
            <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <Button variant="hero" className="w-full" disabled={saving} onClick={() => void add()}>
            {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}
            Log event
          </Button>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-display text-lg">Employment status</h2>
            {employees.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Add employees in Workforce first.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {employees.map((e) => (
                  <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0">
                    <div>
                      <p className="text-sm font-medium">{e.full_name}</p>
                      <p className="text-xs text-muted-foreground">{e.job_title} · {humanize(e.employment_type)}</p>
                    </div>
                    <select
                      className="text-sm bg-transparent border border-border rounded-lg px-3 py-1.5"
                      value={e.status}
                      onChange={(ev) => void changeStatus(e, ev.target.value as EmployeeStatus)}
                    >
                      {EMPLOYEE_STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>

          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading history…
            </div>
          ) : events.length === 0 ? (
            <EmptyState icon={History} title="No lifecycle events yet" description="Promotions, transfers, reviews and exits will build a timeline here." />
          ) : (
            <div className="space-y-3">
              {events.map((ev) => (
                <div key={ev.id} className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{nameOf(ev.employee_id)}</p>
                      <p className="text-sm text-muted-foreground">
                        {ev.title || humanize(ev.event_type)} · {new Date(ev.effective_date).toLocaleDateString()}
                      </p>
                      {ev.notes && <p className="mt-1 text-sm">{ev.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{humanize(ev.event_type)}</Badge>
                      {ev.rating && <Badge variant="secondary">{ev.rating}/5</Badge>}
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
