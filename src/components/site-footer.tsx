import { CONTACT } from "@/components/contact-details";
import { lines, useContent } from "@/lib/content";
import { useEffect, useState } from "react";
import { db } from "@/lib/plans";
import { Link } from "@tanstack/react-router";
import { Leaf, Mail, MapPin, Phone } from "lucide-react";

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
  const link = "transition-opacity hover:opacity-100 hover:underline underline-offset-4";
  return (
    <footer className="bg-foreground text-background">
      <div className="container-leaf grid grid-cols-2 gap-x-6 gap-y-6 py-8 sm:grid-cols-4 lg:grid-cols-[1.7fr_repeat(4,1fr)]">
        <div className="col-span-2 sm:col-span-4 lg:col-span-1">
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-lg gradient-leaf text-primary-foreground"><Leaf className="h-4 w-4" /></span>
            LEAF
          </Link>
          <p className="mt-2 max-w-xs text-xs leading-relaxed opacity-70">{content.blurb}</p>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h4 className="text-xs font-semibold uppercase tracking-wider">{c.title}</h4>
            <ul className="mt-2 space-y-1 text-sm">
              {c.links.map((l) => <li key={l.to}><a href={l.to} className={`opacity-70 ${link}`}>{l.label}</a></li>)}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-background/15">
        <address className="container-leaf flex flex-col gap-2 py-3 text-xs not-italic sm:flex-row sm:flex-wrap sm:gap-x-6">
          <a href={`tel:${CONTACT.phone}`} className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" />{CONTACT.phone}</a>
          <a href={`mailto:${CONTACT.info}`} className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" />{CONTACT.info}</a>
          <span className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 shrink-0" />{CONTACT.address}</span>
        </address>
      </div>
      <div className="border-t border-background/15">
        <div className="container-leaf flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-xs opacity-60">
          <p className="mr-auto">© {new Date().getFullYear()} LEAF, a product of 4GO Technology LTD · CAC Reg. No. {CONTACT.cac}</p>
          <a href="/reviews" className={link}>User reviews</a>
          {pages.map((p) => <a key={p.slug} href={["privacy", "terms", "about"].includes(p.slug) ? `/${p.slug}` : `/p/${p.slug}`} className={link}>{p.title}</a>)}
        </div>
      </div>
    </footer>
  );
}
