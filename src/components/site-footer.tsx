import { CONTACT } from "@/components/contact-details";
import { lines, useContent } from "@/lib/content";
import { useEffect, useState } from "react";
import { db } from "@/lib/plans";
import { Link } from "@tanstack/react-router";
import { Globe2, Leaf } from "lucide-react";

function columns(text: string) {
  const cols: Array<{ title: string; links: Array<{ label: string; to: string }> }> = [];
  for (const line of lines(text)) {
    if (line.startsWith("## ")) cols.push({ title: line.slice(3), links: [] });
    else {
      const [label, to = ""] = line.split("|").map((x) => x.trim());
      // Only site paths and https addresses are accepted
      if (to.startsWith("/") || to.startsWith("https://")) cols.at(-1)?.links.push({ label, to });
    }
  }
  return cols;
}

export function SiteFooter() {
  const content = useContent("footer");
  const cols = columns(content.columns);
  const [pages, setPages] = useState<Array<{ slug: string; title: string }>>([]);
  useEffect(() => {
    void db.from("site_pages").select("slug,title").eq("published", true).eq("show_in_footer", true)
      .then(({ data }: { data: Array<{ slug: string; title: string }> | null }) => setPages(data ?? []));
  }, []);
  return (
    <footer className="border-t border-border bg-card/40">
      <div className="container-leaf py-8 grid grid-cols-2 md:grid-cols-6 gap-x-6 gap-y-5">
        <div className="col-span-2 md:col-span-2">
          <Link to="/" className="flex items-center gap-2 font-display text-xl font-semibold">
            <span className="grid place-items-center h-9 w-9 rounded-xl gradient-leaf text-primary-foreground"><Leaf className="h-5 w-5" /></span>
            LEAF
          </Link>
          <p className="mt-2 text-xs text-muted-foreground max-w-sm">
            {content.blurb}
          </p>
          <address className="mt-2 max-w-sm space-y-0.5 text-xs not-italic text-muted-foreground">
            <p><a href={`tel:${CONTACT.phone}`}>{CONTACT.phone}</a></p>
            <p><a href={`mailto:${CONTACT.info}`}>{CONTACT.info}</a></p>
            <p>{CONTACT.address}</p>
            <p>CAC Reg. No. {CONTACT.cac}</p>
          </address>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h4 className="font-display text-sm font-semibold">{c.title}</h4>
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              {c.links.map((l) => (
                <li key={l.to}><a href={l.to} className="hover:text-foreground">{l.label}</a></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {pages.length > 0 && (
        <div className="container-leaf pb-6 flex flex-wrap gap-4 text-sm text-muted-foreground">
          {pages.map((p) => <a key={p.slug} href={["privacy", "terms", "about"].includes(p.slug) ? `/${p.slug}` : `/p/${p.slug}`} className="hover:text-foreground">{p.title}</a>)}
        </div>
      )}
      <div className="border-t border-border">
        <div className="container-leaf py-3 flex flex-col sm:flex-row gap-3 items-center justify-between text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} LEAF — a product of 4GO Technology LTD. All rights reserved.</p>
          <p className="flex items-center gap-2"><Globe2 className="h-3.5 w-3.5" /> Available worldwide</p>
        </div>
      </div>
    </footer>
  );
}
