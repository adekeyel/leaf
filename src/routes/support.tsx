import { ContactDetails } from "@/components/contact-details";
import { Captcha } from "@/components/captcha";
import { loadPage } from "@/lib/blocks";
import { AddedSections } from "@/components/added-sections";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  AlertTriangle,
  Headphones,
  Building2,
  ShieldAlert,
  ArrowUpRight,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageHero } from "@/components/site-layout";
import { toast } from "sonner";
import { submitContact } from "@/lib/contact";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Support Center — LEAF" },
      {
        name: "description",
        content:
          "Submit a support request, report a Trust & Safety issue, or learn about enterprise support arrangements on LEAF.",
      },
      { property: "og:title", content: "Support Center — LEAF" },
      {
        property: "og:description",
        content: "Professional support when you need it.",
      },
    ],
  }),
  loader: () => loadPage("support"),
  component: Page,
});

const categories = [
  "Account issues",
  "Technical problems",
  "Subscription enquiries",
  "Company verification",
  "Identity verification",
  "Payroll concerns",
  "Employment records",
  "Security matters",
  "General enquiries",
];

const tiers = [
  {
    icon: AlertTriangle,
    title: "Critical Issues",
    tone: "bg-destructive/10 text-destructive",
    body: "Account compromise, fraud reports, security incidents, unauthorized access, or payment irregularities. Critical matters receive immediate attention.",
  },
  {
    icon: Headphones,
    title: "Standard Support",
    tone: "bg-leaf-mint text-leaf-deep",
    body: "Technical assistance, subscription management, feature guidance, and general account support.",
  },
  {
    icon: Building2,
    title: "Enterprise Support",
    tone: "bg-accent text-accent-foreground",
    body: "Dedicated account management and specialized assistance for enterprise customers, based on service agreements.",
  },
];

const reportable = [
  "Fake job postings",
  "Fraudulent activities",
  "Impersonation",
  "Harassment",
  "Discrimination",
  "Community guideline violations",
];

function SupportPage() {
  const [sending, setSending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setSending(true);
    if (await submitContact(form, "Support")) {
      form.reset();
      toast.success("Your support request has been received.");
    }
    setSending(false);
  }

  return (
    <SiteLayout>
      <PageHero
        eyebrow="Support Center"
        title={
          <>
            Professional support, <span className="text-gradient-leaf">when you need it.</span>
          </>
        }
        description="Submit a request, report a Trust & Safety issue, or learn how enterprise customers receive dedicated assistance."
      />

      <section className="container-leaf py-16 grid lg:grid-cols-[1.3fr_1fr] gap-10">
        <form id="support-form" onSubmit={onSubmit} className="rounded-3xl bg-card border border-border p-8 md:p-10 space-y-5">
          <h2 className="font-display text-2xl">Submit a support request</h2>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          <div className="grid sm:grid-cols-2 gap-5">
            <Field label="Full name" name="name" required />
            <Field label="Email" name="email" type="email" required />
          </div>
          <div>
            <label className="text-sm font-medium">Category</label>
            <select
              name="category"
              required
              defaultValue=""
              className="mt-2 w-full rounded-xl border border-input bg-background px-4 h-11 text-sm outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="" disabled>Select a category</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Priority</label>
            <select
              name="priority"
              defaultValue="Standard"
              className="mt-2 w-full rounded-xl border border-input bg-background px-4 h-11 text-sm outline-none focus:ring-2 focus:ring-ring"
            >
              <option>Standard</option>
              <option>Critical</option>
              <option>Enterprise</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Describe your issue</label>
            <textarea
              name="message"
              required
              rows={5}
              className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring resize-none"
              placeholder="Tell us what happened, what you expected, and any steps to reproduce…"
            />
          </div>
          <Captcha />
          <Button type="submit" variant="hero" size="lg" disabled={sending}>
            {sending ? "Sending…" : <>Submit request <Send className="h-4 w-4" /></>}
          </Button>
        </form>

        <aside className="space-y-4">
          {tiers.map((t) => (
            <div key={t.title} className="rounded-2xl border border-border bg-card p-6">
              <div className={`h-10 w-10 grid place-items-center rounded-xl ${t.tone}`}>
                <t.icon className="h-4 w-4" />
              </div>
              <p className="mt-4 font-display text-lg">{t.title}</p>
              <p className="mt-2 text-sm text-muted-foreground">{t.body}</p>
            </div>
          ))}
        </aside>
      </section>

      <section className="bg-leaf-mint/40 border-y border-border/60">
        <div className="container-leaf py-16 grid lg:grid-cols-2 gap-8">
          <div className="rounded-3xl bg-background border border-border p-8">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 grid place-items-center rounded-xl bg-destructive/10 text-destructive">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <h3 className="font-display text-xl">Report Trust &amp; Safety issues</h3>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Users may report the following. All reports are reviewed according to our Trust &amp;
              Safety procedures.
            </p>
            <ul className="mt-4 grid sm:grid-cols-2 gap-2 text-sm">
              {reportable.map((r) => (
                <li key={r} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" /> {r}
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <Button asChild variant="outline">
                <a href="#support-form">Report an issue <ArrowUpRight className="h-4 w-4" /></a>
              </Button>
            </div>
          </div>
          <div className="rounded-3xl bg-background border border-border p-8">
            <h3 className="font-display text-xl">Escalation process</h3>
            <p className="mt-3 text-sm text-muted-foreground">
              If an issue cannot be resolved through standard support channels, it may be escalated
              to specialized teams for further investigation and resolution.
            </p>
            <h3 className="mt-8 font-display text-xl">Our commitment</h3>
            <p className="mt-3 text-sm text-muted-foreground">
              We are committed to providing professional, respectful, and efficient support
              services that help users achieve their goals and maintain confidence in the LEAF
              platform.
            </p>
            <div className="mt-6 flex gap-3">
              <Button asChild variant="hero"><Link to="/contact">Contact us</Link></Button>
              <Button asChild variant="outline"><Link to="/faq">View FAQ</Link></Button>
            </div>
          </div>
        </div>
      </section>
      <ContactDetails />
    </SiteLayout>
  );
}

function Field(props: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const { label, ...rest } = props;
  return (
    <div>
      <label className="text-sm font-medium">{label}</label>
      <input
        {...rest}
        className="mt-2 w-full rounded-xl border border-input bg-background px-4 h-11 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
    </div>
  );
}

function Page() {
  const built = Route.useLoaderData();
  const original = Route.useSearch() as { original?: unknown };
  return <AddedSections.Provider value={built && !original.original ? built.blocks : []}><SupportPage /></AddedSections.Provider>;
}
