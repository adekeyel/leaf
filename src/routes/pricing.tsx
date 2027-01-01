import { useStaffing } from "@/lib/staffing";
import { loadPage } from "@/lib/blocks";
import { AddedSections } from "@/components/added-sections";
import { useEffect, useState } from "react";
import { fetchPlans, naira, type Plan } from "@/lib/plans";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageHero } from "@/components/site-layout";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — LEAF" },
      { name: "description", content: "Free for job seekers. Scalable subscriptions for employers — from startups to enterprise." },
      { property: "og:title", content: "Pricing — LEAF" },
      { property: "og:description", content: "Transparent pricing for recruiters and talent. Start free." },
    ],
  }),
  loader: () => loadPage("pricing"),
  component: Page,
});

type Card = { name: string; price: string; per: string; features: string[]; cta: string };
const card = (p: Plan): Card => {
  const free = p.tier === "free";
  return {
    name: p.name,
    price: free ? "₦0" : p.price_ngn ? naira(p.price_ngn) : "Custom",
    per: free ? (p.duration_days >= 36500 ? "/forever" : `/${p.duration_days} days`) : p.price_ngn ? `/${p.duration_days} days` : "",
    features: p.features,
    cta: free ? "Get started" : p.price_ngn ? "Choose plan" : "Contact sales",
  };
};

function PlanCard({ p }: { p: { name: string; price: string; per: string; features: string[]; cta: string; tag?: string; featured?: boolean } }) {
  return (
    <div className={`rounded-2xl p-7 flex flex-col ${p.featured ? "bg-foreground text-background border border-foreground shadow-2xl" : "bg-card border border-border"}`}>
      {p.featured && <span className="inline-block self-start text-xs px-2 py-0.5 rounded-full bg-primary text-primary-foreground mb-3">Most popular</span>}
      <h3 className="text-xl">{p.name}</h3>
      {p.tag && <p className={`mt-1 text-sm ${p.featured ? "text-background/70" : "text-muted-foreground"}`}>{p.tag}</p>}
      <div className="mt-5 flex items-baseline gap-1">
        <span className="font-display text-4xl">{p.price}</span>
        <span className={`text-sm ${p.featured ? "text-background/60" : "text-muted-foreground"}`}>{p.per}</span>
      </div>
      <ul className="mt-6 space-y-2 text-sm flex-1">
        {p.features.map((f) => (
          <li key={f} className="flex items-start gap-2">
            <Check className={`h-4 w-4 mt-0.5 shrink-0 ${p.featured ? "text-primary-glow" : "text-primary"}`} />{f}
          </li>
        ))}
      </ul>
      <Button asChild variant={p.featured ? "hero" : "outline"} className="mt-7 w-full">
        <Link to={p.cta === "Contact sales" ? "/contact" : p.cta === "Choose plan" ? "/upgrade" : "/signup"}>{p.cta}</Link>
      </Button>
    </div>
  );
}

function PricingPage() {
  const staffingOn = useStaffing()?.on;
  const [plans, setPlans] = useState<Plan[]>([]);
  useEffect(() => { void fetchPlans().then((all) => setPlans(all.filter((p) => p.active))).catch(() => {}); }, []);
  const seekerPlans = plans.filter((p) => p.audience === "talent").map(card);
  const companyPlans = plans.filter((p) => p.audience === "company").map(card);
  return (
    <SiteLayout>
      <PageHero
        eyebrow="Pricing"
        title={<>Plans that <span className="text-gradient-leaf">grow with your team.</span></>}
        description="Free for job seekers. Scalable subscriptions for employers — from startups to enterprise."
      />

      <section className="container-leaf py-20">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl md:text-3xl">For job seekers</h2>
          <Link to="/talent" className="text-sm text-primary inline-flex items-center gap-1">More for talent <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
        <div className="grid md:grid-cols-2 gap-5 max-w-3xl">
          {seekerPlans.map((p) => <PlanCard key={p.name} p={p} />)}
        </div>
      </section>

      <section className="container-leaf pb-24">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl md:text-3xl">For companies</h2>
          <Link to="/companies" className="text-sm text-primary inline-flex items-center gap-1">More for companies <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {companyPlans.map((p) => <PlanCard key={p.name} p={p} />)}
        </div>
      </section>

      <section className="container-leaf pb-24">
        <div className="rounded-3xl gradient-leaf text-primary-foreground p-10 md:p-14 text-center">
          <h2 className="text-3xl md:text-4xl max-w-2xl mx-auto">Need something custom?</h2>
          <p className="mt-4 text-primary-foreground/85">Talk to our team about enterprise licensing{staffingOn ? ", staffing partnerships" : ""} and integrations.</p>
          <Button asChild variant="soft" size="lg" className="mt-8"><Link to="/contact">Contact sales <ArrowRight className="h-4 w-4" /></Link></Button>
        </div>
      </section>
    </SiteLayout>
  );
}

function Page() {
  const built = Route.useLoaderData();
  const original = Route.useSearch() as { original?: unknown };
  return <AddedSections.Provider value={built && !original.original ? built.blocks : []}><PricingPage /></AddedSections.Provider>;
}
