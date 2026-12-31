import { useEffect, useState } from "react";
import { BlockPage } from "@/components/block-page";
import { PageHero, SiteLayout } from "@/components/site-layout";
import { db } from "@/lib/plans";

/** Shows the admin's published page for this address, or the fallback. */
export function CmsPage({ slug, fallback }: { slug: string; fallback: React.ReactNode }) {
  const [page, setPage] = useState<{ title: string; body: string } | null>(null);
  useEffect(() => {
    setPage(null);
    void db.from("site_pages").select("title,body,blocks").eq("slug", slug).eq("published", true).maybeSingle()
      .then(({ data }: { data: { title: string; body: string } | null }) => setPage(data));
  }, [slug]);
  if (!page) return <>{fallback}</>;
  if ((page as any).blocks?.length) return <BlockPage blocks={(page as any).blocks} />;
  return (
    <SiteLayout>
      <PageHero eyebrow="LEAF" title={page.title} description="" />
      <article className="container-leaf max-w-3xl py-12 space-y-4">
        {page.body.split(/\n\s*\n/).map((block, i) => {
          const lines = block.trim().split("\n");
          if (lines[0].startsWith("## ")) return <div key={i}><h2 className="text-2xl">{lines[0].slice(3)}</h2><p className="mt-2 whitespace-pre-line">{lines.slice(1).join("\n")}</p></div>;
          if (lines.every((l) => l.startsWith("- "))) return <ul key={i} className="list-disc pl-5">{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>;
          return <p key={i} className="whitespace-pre-line">{block}</p>;
        })}
      </article>
    </SiteLayout>
  );
}
