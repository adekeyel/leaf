import { loadPage } from "@/lib/blocks";
import { AddedSections } from "@/components/added-sections";
import { lines, useContent } from "@/lib/content";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageHero } from "@/components/site-layout";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — LEAF" },
      {
        name: "description",
        content:
          "Answers to common questions about LEAF — for job seekers, employers, security, and support.",
      },
      { property: "og:title", content: "FAQ — LEAF" },
      {
        property: "og:description",
        content: "Frequently asked questions about the LEAF platform.",
      },
    ],
  }),
  loader: () => loadPage("faq"),
  component: Page,
});

function parse(text: string) {
  const groups: Array<{ title: string; items: Array<{ q: string; a: string }> }> = [];
  for (const line of lines(text)) {
    if (line.startsWith("## ")) groups.push({ title: line.slice(3), items: [] });
    else if (line.startsWith("Q:")) groups.at(-1)?.items.push({ q: line.slice(2).trim(), a: "" });
    else {
      const item = groups.at(-1)?.items.at(-1);
      if (item) item.a = `${item.a} ${line.replace(/^A:/, "")}`.trim();
    }
  }
  return groups;
}

function FaqPage() {
  const groups = parse(useContent("faq").questions);
  return (
    <SiteLayout>
      <PageHero
        eyebrow="FAQ"
        title={
          <>
            Frequently asked <span className="text-gradient-leaf">questions.</span>
          </>
        }
        description="Quick answers to the things people ask most about LEAF."
      />
      <section className="container-leaf py-16 grid lg:grid-cols-[260px_1fr] gap-10">
        <nav className="hidden lg:block sticky top-24 self-start space-y-2 text-sm">
          {groups.map((g) => (
            <a
              key={g.title}
              href={`#${g.title.toLowerCase().replace(/\s+/g, "-")}`}
              className="block px-3 py-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {g.title}
            </a>
          ))}
        </nav>
        <div className="space-y-10">
          {groups.map((g) => (
            <div
              key={g.title}
              id={g.title.toLowerCase().replace(/\s+/g, "-")}
              className="rounded-3xl border border-border bg-card p-6 md:p-8 scroll-mt-24"
            >
              <h2 className="font-display text-2xl">{g.title}</h2>
              <Accordion type="single" collapsible className="mt-4">
                {g.items.map((it) => (
                  <AccordionItem key={it.q} value={it.q}>
                    <AccordionTrigger>{it.q}</AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">{it.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          ))}
        </div>
      </section>
      <section className="container-leaf pb-24">
        <div className="rounded-3xl gradient-leaf text-primary-foreground p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-2xl">Still have questions?</h3>
            <p className="mt-2 text-sm opacity-85 max-w-xl">
              Our team is happy to help with anything from account setup to enterprise rollouts.
            </p>
          </div>
          <div className="flex gap-3">
            <Button asChild size="lg" variant="secondary">
              <Link to="/support">Contact support</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="bg-transparent border-white/40 text-primary-foreground hover:bg-white/10 hover:text-primary-foreground">
              <Link to="/help">Help Center</Link>
            </Button>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}

function Page() {
  const built = Route.useLoaderData();
  const original = Route.useSearch() as { original?: unknown };
  return <AddedSections.Provider value={built && !original.original ? built.blocks : []}><FaqPage /></AddedSections.Provider>;
}
