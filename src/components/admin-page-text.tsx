import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { collectText } from "@/lib/page-text";
import { db } from "@/lib/plans";

const PAGES = [
  ["/contact", "Contact"], ["/about", "About"], ["/platform", "Platform"], ["/ai", "AI Suite"], ["/companies", "For Companies"],
  ["/talent", "For Talent"], ["/careers", "Careers"], ["/help", "Help Center"], ["/support", "Support Center"],
  ["/pricing", "Pricing"], ["/faq", "FAQ"], ["/", "Home"], ["/privacy", "Privacy"], ["/terms", "Terms"],
];

export function AdminPageText() {
  const [path, setPath] = useState("/contact");
  const [items, setItems] = useState<Array<{ key: string; original: string }> | null>(null);
  const [saved, setSaved] = useState<Record<string, string> | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [find, setFind] = useState("");

  useEffect(() => {
    setItems(null); setSaved(null); setValues({});
    let current = true;
    void db.from("site_content").select("data").eq("key", `text:${path}`).maybeSingle().then(({ data, error }: any) => {
      if (!current) return;
      // Stay empty on error, so saving can't wipe earlier edits
      if (error) return toast.error(error.message);
      setSaved(data?.data ?? {}); setValues(data?.data ?? {});
    });
    return () => { current = false; };
  }, [path]);

  // Give the hidden page a moment to load its content before reading it
  const read = (frame: HTMLIFrameElement) => {
    setTimeout(() => {
      const root = frame.isConnected && frame.contentDocument?.querySelector("[data-editable]");
      if (root) setItems([...new Map(collectText(root).map((t) => [t.key, { key: t.key, original: t.original }])).values()]);
    }, 2500);
  };

  const save = async (next: Record<string, string>) => {
    const changed = Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== (items?.find((i) => i.key === k)?.original ?? k)));
    const { error } = await db.from("site_content").upsert({ key: `text:${path}`, data: changed });
    if (error) return toast.error(error.message);
    setSaved(changed); setValues(changed); toast.success("Published to the site.");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {PAGES.map(([p, name]) => <Button key={p} size="sm" variant={p === path ? "hero" : "outline"} onClick={() => setPath(p)}>{name}</Button>)}
      </div>
      <iframe key={path} title="Page being read" src={`${path}?original=1`} onLoad={(e) => read(e.currentTarget)}
        aria-hidden tabIndex={-1} className="fixed -left-[2000px] top-0 h-[900px] w-[1280px]" />
      {!items || !saved ? <p className="text-sm text-muted-foreground">Reading the page…</p> : (
        <div className="space-y-3 rounded-xl border border-border bg-card p-5">
          <Input value={find} onChange={(e) => setFind(e.target.value)} placeholder={`Find among ${items.length} items`} />
          {items.map(({ key, original }) => {
            if (!key.toLowerCase().includes(find.toLowerCase())) return null;
            const value = values[key] ?? original;
            const set = (v: string) => setValues((x) => ({ ...x, [key]: v }));
            const kind = /^(link|image|section|placeholder):/.exec(key)?.[1];
            if (kind === "section") return (
              <label key={key} className="flex gap-2 text-sm"><input type="checkbox" checked={value === "hidden"} onChange={(e) => set(e.target.checked ? "hidden" : "shown")} />Hide section: {key.slice(8)}</label>
            );
            return (
              <label key={key} className="grid gap-1 text-xs text-muted-foreground">{kind ? `${kind}: ${original}` : ""}
                <textarea aria-label={key} rows={Math.ceil(value.length / 80) || 1} value={value} onChange={(e) => set(e.target.value)}
                  className={`w-full rounded-md border bg-background p-2 text-sm text-foreground ${value !== original ? "border-primary" : "border-input"}`} />
              </label>
            );
          })}
          <div className="sticky bottom-0 flex justify-between gap-2 bg-card py-3">
            <Button variant="ghost" onClick={() => window.confirm("Restore this page's original wording?") && void save({})}>Restore original</Button>
            <Button variant="hero" onClick={() => void save(values)}>Save and publish</Button>
          </div>
        </div>
      )}
    </div>
  );
}
