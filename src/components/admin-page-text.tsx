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
  const [keys, setKeys] = useState<string[] | null>(null);
  const [saved, setSaved] = useState<Record<string, string> | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [find, setFind] = useState("");

  useEffect(() => {
    setKeys(null); setSaved(null); setValues({});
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
      if (root) setKeys([...new Set(collectText(root).map((t) => t.key))]);
    }, 2500);
  };

  const save = async (next: Record<string, string>) => {
    const changed = Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== k));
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
      {!keys || !saved ? <p className="text-sm text-muted-foreground">Reading the page…</p> : (
        <div className="space-y-3 rounded-xl border border-border bg-card p-5">
          <Input value={find} onChange={(e) => setFind(e.target.value)} placeholder={`Find among ${keys.length} pieces of text`} />
          {keys.map((k, i) => k.toLowerCase().includes(find.toLowerCase()) && (
            <textarea key={k} aria-label={`Text ${i + 1}`} rows={Math.ceil((values[k] ?? k).length / 80) || 1} value={values[k] ?? k}
              onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
              className={`w-full rounded-md border bg-background p-2 text-sm ${(values[k] ?? k) !== k ? "border-primary" : "border-input"}`} />
          ))}
          <div className="sticky bottom-0 flex justify-between gap-2 bg-card py-3">
            <Button variant="ghost" onClick={() => window.confirm("Restore this page's original wording?") && void save({})}>Restore original</Button>
            <Button variant="hero" onClick={() => void save(values)}>Save and publish</Button>
          </div>
        </div>
      )}
    </div>
  );
}
