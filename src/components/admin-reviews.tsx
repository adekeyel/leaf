import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/plans";

export function AdminReviews() {
  const [rows, setRows] = useState<Array<Record<string, any>>>([]);
  const load = () => db.from("site_reviews").select("*").order("created_at", { ascending: false })
    .then(({ data, error }: any) => (error ? toast.error(error.message) : setRows(data ?? [])));
  useEffect(() => { void load(); }, []);
  const act = async (q: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await q;
    if (error) toast.error(error.message); else void load();
  };
  return (
    <div className="mb-8 space-y-2 rounded-xl border border-border bg-card p-5 text-sm">
      <h2 className="text-lg">User reviews</h2>
      {rows.length === 0 && <p className="text-muted-foreground">None yet.</p>}
      {rows.map((r) => (
        <div key={r.user_id} className="flex flex-wrap items-center gap-2 border-t border-border pt-2">
          <p className="min-w-0 flex-1"><b>{r.rating}/5 {r.name}</b>: {r.comment}</p>
          <Button size="sm" variant={r.approved ? "outline" : "hero"} onClick={() => void act(db.from("site_reviews").update({ approved: !r.approved }).eq("user_id", r.user_id))}>{r.approved ? "Hide" : "Publish"}</Button>
          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => window.confirm("Delete this review?") && void act(db.from("site_reviews").delete().eq("user_id", r.user_id))}>Delete</Button>
        </div>
      ))}
    </div>
  );
}
