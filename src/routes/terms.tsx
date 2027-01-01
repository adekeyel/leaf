import { loadPage } from "@/lib/blocks";
import { AddedSections } from "@/components/added-sections";
import { CmsPage } from "@/components/cms-page";
import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site-layout";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms of Service — LEAF" }, { name: "description", content: "Terms governing the use of the LEAF platform by 4GO Technology LTD." }] }),
  loader: () => loadPage("terms"),
  component: Page,
});

function Terms() {
  return (
    <SiteLayout>
      <PageHero eyebrow="Legal" title="Terms of Service" description="Last updated June 24, 2026" />
      <section className="container-leaf py-16 max-w-3xl prose prose-sm">
        <h2>1. Agreement</h2>
        <p>These Terms govern your access to and use of LEAF, an AI-powered recruitment and workforce management platform operated by 4GO Technology LTD.</p>
        <h2>2. Accounts</h2>
        <p>You must provide accurate information when registering and are responsible for the security of your credentials. Accounts are personal and non-transferable.</p>
        <h2>3. Acceptable use</h2>
        <p>You may not use LEAF to discriminate against candidates, post unlawful content, or attempt to reverse engineer the platform.</p>
        <h2>4. AI features</h2>
        <p>LEAF uses AI to assist with screening, matching and content generation. AI outputs are decision support; final hiring decisions remain with employers and must comply with applicable law.</p>
        <h2>5. Payments</h2>
        <p>Paid plans are billed in advance. Fees are non-refundable except where required by law.</p>
        <h2>6. Liability</h2>
        <p>LEAF is provided on an "as is" basis. To the maximum extent permitted by law, 4GO Technology LTD's liability is limited to the fees paid in the preceding 12 months.</p>
        <h2>7. Contact</h2>
        <p>Questions? Email legal@4gotechnology.com.</p>
      </section>
    </SiteLayout>
  );
}

function Page() {
  const built = Route.useLoaderData();
  const original = Route.useSearch() as { original?: unknown };
  return <AddedSections.Provider value={built && !original.original ? built.blocks : []}><CmsPage slug="terms" fallback={<Terms />} /></AddedSections.Provider>;
}
