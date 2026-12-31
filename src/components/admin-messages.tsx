import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function AdminMessages() {
  const [rows, setRows] = useState<Array<{ id: string; name: string; email: string; subject: string; message: string; created_at: string }>>([]);
  const [note, setNote] = useState("Loading…");
  useEffect(() => {
    void supabase.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(100)
      .then(({ data, error }) => {
        setRows(data ?? []);
        setNote(error ? error.message : data?.length ? "" : "No messages yet.");
      });
  }, []);
  return (
    <div className="space-y-3">
      {note && <p className="text-sm text-muted-foreground">{note}</p>}
      {rows.map((m) => (
        <div key={m.id} className="rounded-2xl border border-border bg-card p-4">
          <p className="text-sm font-medium">{m.subject}</p>
          <p className="text-xs text-muted-foreground">{m.name} · {m.email} · {new Date(m.created_at).toLocaleString()}</p>
          <p className="mt-2 text-sm whitespace-pre-wrap">{m.message}</p>
        </div>
      ))}
    </div>
  );
}
