import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { emptyBlock, type Block } from "@/lib/blocks";
import { DEFAULTS } from "@/lib/content";
import { db } from "@/lib/plans";
import { supabase } from "@/integrations/supabase/client";

const PAGES = ["home", "faq", "pricing", "careers", "contact", "about", "platform", "ai", "companies", "talent", "help", "support", "privacy", "terms"];

/** Turns the page as it looks now into editable sections. */
function importPage(doc: Document): Block[] {
  const clean = (e: Element | null) => e?.textContent?.replace(/\s+/g, " ").trim().replaceAll("|", "/") ?? "";
  return [...doc.querySelectorAll("main section, main article")].filter((s) => !s.parentElement?.closest("section, article")).map((s) => {
    const cards = [...s.querySelectorAll("h3")].map((h) => `${clean(h)} | ${clean(h.parentElement!.querySelector("p"))} | ${h.closest("a")?.getAttribute("href") ?? ""}`);
    const inCard = (e: Element) => [...s.querySelectorAll("h3")].some((h) => h.parentElement!.contains(e));
    return {
      ...emptyBlock(),
      title: clean(s.querySelector("h1, h2")),
      text: [...s.querySelectorAll("p, li")].filter((e) => !inCard(e) && !e.closest("form")).map(clean).filter(Boolean).join("\n"),
      image: s.querySelector("img")?.getAttribute("src") ?? "",
      cards: cards.join("\n"),
      buttons: [...s.querySelectorAll("a[href]")].filter((a) => !inCard(a) && !a.closest("h3")).map((a) => `${clean(a)} | ${a.getAttribute("href")}`).join("\n"),
      form: !!s.querySelector("form"),
    };
  });
}

/** Adds the live parts (jobs, plans, questions) that copying text alone would miss. */
async function withLiveParts(slug: string, blocks: Block[]): Promise<Block[]> {
  const live = (widget: string, title: string): Block => ({ ...emptyBlock(), widget, title });
  if (slug === "home") return [{ ...(blocks[0] ?? emptyBlock()), widget: "search" }, live("latest-jobs", "Latest jobs"), ...blocks.slice(2)];
  if (slug === "careers") return [...blocks, live("openings", "Current opportunities")];
  if (slug === "pricing") return [...blocks.slice(0, 1), live("plans", "Plans")];
  if (slug === "faq") {
    const { data } = await db.from("site_content").select("data").eq("key", "faq").maybeSingle();
    const groups = String(data?.data?.questions ?? DEFAULTS.faq.questions).split(/^## /m).filter((g) => g.trim());
    return [...blocks.slice(0, 1), ...groups.map((g) => {
      const [title, ...rest] = g.split("\n");
      const cards = [...rest.join("\n").matchAll(/^Q:(.*)\nA:(.*)$/gm)].map((m) => `${m[1].trim()} | ${m[2].trim()}`).join("\n");
      return { ...emptyBlock(), title, cards, collapsible: true };
    })];
  }
  return blocks;
}

export function AdminBuilder() {
  const [slug, setSlug] = useState("contact");
  const [page, setPage] = useState<{ title: string; blocks: Block[]; published: boolean } | null>(null);
  const [importing, setImporting] = useState(false);
  useEffect(() => {
    let current = true;
    setPage(null); setImporting(false);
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
    setPage((p) => p && { ...p, published }); toast.success(published ? "Published." : "Saved. The original page is showing.");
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
      <div className="flex flex-wrap gap-2">{PAGES.map((p) => <Button key={p} size="sm" className="capitalize" variant={p === slug ? "hero" : "outline"} onClick={() => setSlug(p)}>{p}</Button>)}</div>
      {importing && <iframe title="Page being copied" src={`/${slug === "home" ? "" : slug}?original=1`} aria-hidden tabIndex={-1} className="fixed -left-[2000px] top-0 h-[900px] w-[1280px]"
        onLoad={(e) => { const f = e.currentTarget; setTimeout(() => { if (f.isConnected && f.contentDocument) { void withLiveParts(slug, importPage(f.contentDocument)).then((b) => { setBlocks(b); setImporting(false); }); } }, 2500); }} />}
      {page && (
        <>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={importing} onClick={() => (!page.blocks.length || window.confirm("Replace these sections with the original page?")) && setImporting(true)}>{importing ? "Copying…" : "Copy current page"}</Button>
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
            <Button variant="hero" disabled={!page.blocks.length || importing} onClick={() => void save(true)}>Publish</Button>
          </div>
        </>
      )}
    </div>
  );
}
