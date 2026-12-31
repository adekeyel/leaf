import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/plans";

type Field = { key: string; label: string; type?: "area" | "check" | "select"; options?: string[]; required?: boolean };
type Row = Record<string, any>;

/** List, create, edit and delete rows of one table. */
function Crud({ table, pk, noun, fields, defaults, note, onChange }: {
  table: string; pk: string; noun: string; fields: Field[]; defaults: Row; note: (r: Row) => string; onChange?: () => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [form, setForm] = useState<{ row: Row; id: string | null } | null>(null);
  const load = async () => {
    const { data, error } = await db.from(table).select("*").order(pk === "id" ? "created_at" : pk, { ascending: pk !== "id" });
    if (error) toast.error(error.message);
    setRows(data ?? []);
  };
  useEffect(() => { void load(); }, []);
  const done = () => { setForm(null); void load(); onChange?.(); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const row = Object.fromEntries([...fields.map((f) => f.key), ...Object.keys(defaults)].map((k) => [k, form!.row[k] ?? null]));
    const { error } = form!.id ? await db.from(table).update(row).eq(pk, form!.id) : await db.from(table).insert(row);
    if (error) return toast.error(error.message);
    toast.success("Saved."); done();
  };
  const remove = async (r: Row) => {
    if (!window.confirm(`Delete "${r.title}"? This cannot be undone.`)) return;
    const { error } = await db.from(table).delete().eq(pk, r[pk]);
    if (error) toast.error(error.message); else done();
  };
  const set = (k: string, v: unknown) => setForm((x) => x && { ...x, row: { ...x.row, [k]: v } });
  const box = "w-full rounded-md border border-input bg-background p-2 text-sm font-normal";

  return (
    <div className="space-y-4">
      <Button variant="hero" onClick={() => setForm({ row: defaults, id: null })}>New {noun}</Button>
      {form && (
        <form onSubmit={save} className="rounded-xl border border-border bg-card p-5 grid gap-3">
          {fields.map((f) => (
            <label key={f.key} className="text-sm font-medium grid gap-1">
              {f.label}
              {f.type === "area" ? <textarea rows={10} className={box} value={form.row[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} />
                : f.type === "check" ? <input type="checkbox" className="h-4 w-4" checked={!!form.row[f.key]} onChange={(e) => set(f.key, e.target.checked)} />
                : f.type === "select" ? <select className={box} value={form.row[f.key]} onChange={(e) => set(f.key, e.target.value)}>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
                : <input className={box} required={f.required} value={form.row[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} />}
            </label>
          ))}
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setForm(null)}>Cancel</Button><Button variant="hero">Save</Button></div>
        </form>
      )}
      <ul className="rounded-xl border border-border bg-card divide-y divide-border">
        {rows.map((r) => (
          <li key={r[pk]} className="flex items-center gap-3 px-4 py-3 text-sm">
            <div className="min-w-0 flex-1"><p className="font-medium truncate">{r.title}</p><p className="text-xs text-muted-foreground">{note(r)}</p></div>
            <Button size="sm" variant="ghost" onClick={() => setForm({ row: r, id: r[pk] })}>Edit</Button>
            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => void remove(r)}>Delete</Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AdminPages() {
  return (
    <>
      <p className="text-sm text-muted-foreground mb-4">To replace a built-in page, use the address privacy, terms or about and tick Published. In the text, start a heading with ## and a bullet with -.</p>
      <Crud table="site_pages" pk="slug" noun="page" defaults={{ published: false, show_in_footer: false, body: "" }}
        note={(r) => `${["privacy", "terms", "about"].includes(r.slug) ? "/" : "/p/"}${r.slug} · ${r.published ? "Published" : "Draft"}`}
        fields={[
          { key: "title", label: "Title", required: true },
          { key: "slug", label: "Address (lowercase letters, numbers, hyphens)", required: true },
          { key: "body", label: "Text", type: "area" },
          { key: "published", label: "Published", type: "check" },
          { key: "show_in_footer", label: "Show link in footer", type: "check" },
        ]} />
    </>
  );
}
