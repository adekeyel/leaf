import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { emptyBlock, type Block } from "@/lib/blocks";
import { db } from "@/lib/plans";
import { supabase } from "@/integrations/supabase/client";

const PAGES = ["home", "faq", "pricing", "careers", "contact", "about", "platform", "ai", "companies", "talent", "help", "support", "privacy", "terms"];

export function AdminBuilder() {
  const [slug, setSlug] = useState("contact");
  const [page, setPage] = useState<{ title: string; blocks: Block[]; published: boolean } | null>(null);
  useEffect(() => {
    let current = true;
    setPage(null);
    void db.from("site_pages").select("title,blocks,published").eq("slug", slug).maybeSingle().then(({ data, error }: any) => {
      if (!current) return;
      if (error) toast.error(error.message);
      else setPage(data ?? { title: slug.replace(/^./, (c) => c.toUpperCase()), blocks: [], published: false });
    });
    return () => { current = false; };
  }, [slug]);

  const setBlocks = (blocks: Block[]) => setPage((p) => p && { ...p, blocks });
  const change = (i: number, patch: Partial<Block>) => setBlocks(page!.blocks.map((b, n) => (n === i ? { ...b, ...patch } : b)));
  const move = (i: number, by: number) => { const next = [...page!.blocks]; next.splice(i + by, 0, ...next.splice(i, 1)); setBlocks(next); };
  const save = async (published: boolean) => {
    const { error } = await db.from("site_pages").upsert({ slug, ...page, published });
    if (error) return toast.error(error.message);
    setPage((p) => p && { ...p, published }); toast.success(published ? "Published." : "Saved. The added sections are hidden.");
  };
  const upload = async (i: number, file?: File) => {
    if (!file) return;
    const path = `${crypto.randomUUID()}.${file.name.split(".").pop()}`;
    const { error } = await supabase.storage.from("site").upload(path, file);
    if (error) return toast.error(error.message);
    change(i, { image: supabase.storage.from("site").getPublicUrl(path).data.publicUrl });
  };
  const box = "w-full rounded-md border border-input bg-background p-2 text-sm font-normal";
  const field = (i: number, b: Block, k: "title" | "text" | "cards" | "buttons" | "image", label: string, lines: number) => (
    <label className="grid gap-1 text-sm font-medium">{label}<textarea rows={lines} className={box} value={b[k]} onChange={(e) => change(i, { [k]: e.target.value })} /></label>
  );

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Sections you add appear below the page’s original design. To change existing words, links, images or hide a section, use Page text.</p>
      <div className="flex flex-wrap gap-2">{PAGES.map((p) => <Button key={p} size="sm" className="capitalize" variant={p === slug ? "hero" : "outline"} onClick={() => setSlug(p)}>{p}</Button>)}</div>
      {page && (
        <>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setBlocks([...page.blocks, emptyBlock()])}>Add section</Button>
          </div>
          {page.blocks.map((b, i) => (
            <fieldset key={b.id} className="grid gap-3 rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-1"><legend className="mr-auto text-sm font-semibold">Section {i + 1}</legend>
                <Button size="sm" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)}>Up</Button>
                <Button size="sm" variant="ghost" disabled={i === page.blocks.length - 1} onClick={() => move(i, 1)}>Down</Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => window.confirm("Remove this section?") && setBlocks(page.blocks.filter((_, n) => n !== i))}>Remove</Button>
              </div>
              {field(i, b, "title", "Heading (*asterisks* colour words)", 1)}
              {field(i, b, "text", "Text", 3)}
              {field(i, b, "cards", "Cards: title | text | link", 3)}
              {field(i, b, "buttons", "Buttons: label | link", 2)}
              {field(i, b, "image", "Image address", 1)}
              <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Upload image" onChange={(e) => void upload(i, e.target.files?.[0])} />
              <label className="grid gap-1 text-sm font-medium">Live content
                <select className={box} value={b.widget ?? ""} onChange={(e) => change(i, { widget: e.target.value })}>
                  {[["", "None"], ["search", "Job search box"], ["latest-jobs", "Latest jobs"], ["openings", "Career openings"], ["plans", "Price plans"]].map(([v, n]) => <option key={v} value={v}>{n}</option>)}
                </select>
              </label>
              <label className="flex gap-2 text-sm"><input type="checkbox" checked={b.collapsible} onChange={(e) => change(i, { collapsible: e.target.checked })} />Cards open on click</label>
              <label className="flex gap-2 text-sm"><input type="checkbox" checked={b.form} onChange={(e) => change(i, { form: e.target.checked })} />Include contact form</label>
            </fieldset>
          ))}
          <div className="sticky bottom-0 flex justify-end gap-2 bg-muted py-3">
            <Button variant="outline" onClick={() => void save(false)}>{page.published ? "Unpublish" : "Save draft"}</Button>
            <Button variant="hero" disabled={!page.blocks.length} onClick={() => void save(true)}>Publish</Button>
          </div>
        </>
      )}
    </div>
  );
}
