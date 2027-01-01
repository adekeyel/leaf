import { loadPage } from "@/lib/blocks";
import { AddedSections } from "@/components/added-sections";
import { CmsPage } from "@/components/cms-page";
import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site-layout";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy Policy — LEAF" }, { name: "description", content: "How LEAF and 4GO Technology LTD handle and protect your personal data." }] }),
  loader: () => loadPage("privacy"),
  component: Page,
});

function Privacy() {
  return (
    <SiteLayout>
      <PageHero eyebrow="Legal" title="Privacy Policy" description="Last updated June 24, 2026" />
      <section className="container-leaf py-16 max-w-3xl prose prose-sm">
        <h2>What we collect</h2>
        <p>Account details, CV and profile data, application and message history, device and usage data.</p>
        <h2>How we use it</h2>
        <p>To operate LEAF, match you with relevant opportunities or candidates, run payroll where applicable, and improve our AI models with appropriate safeguards.</p>
        <h2>Lawful basis</h2>
        <p>We process personal data under contract, consent, legitimate interest and legal obligation as defined by GDPR and other applicable laws.</p>
        <h2>Your rights</h2>
        <p>You may access, correct, export or delete your data at any time from Settings, or by emailing privacy@4gotechnology.com.</p>
        <h2>Data residency</h2>
        <p>Data is stored in the region of your primary entity. Cross-border transfers are protected by Standard Contractual Clauses.</p>
        <h2>Security</h2>
        <p>We follow industry best practice: encryption at rest and in transit, least-privilege access, regular audits and SOC 2 controls.</p>
      </section>
    </SiteLayout>
  );
}

function Page() {
  const built = Route.useLoaderData();
  const original = Route.useSearch() as { original?: unknown };
  return <AddedSections.Provider value={built && !original.original ? built.blocks : []}><CmsPage slug="privacy" fallback={<Privacy />} /></AddedSections.Provider>;
}
