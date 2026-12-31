import { Captcha } from "@/components/captcha";
import { loadPage } from "@/lib/blocks";
import { BlockPage } from "@/components/block-page";
import { pairs, useContent } from "@/lib/content";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Mail,
  LifeBuoy,
  Handshake,
  Building2,
  Newspaper,
  Briefcase,
  ShieldAlert,
  Send,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageHero } from "@/components/site-layout";
import { toast } from "sonner";
import { submitContact } from "@/lib/contact";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — LEAF" },
      {
        name: "description",
        content:
          "Talk to the LEAF team about general enquiries, customer support, partnerships, enterprise solutions, media, careers, and Trust & Safety.",
      },
      { property: "og:title", content: "Contact — LEAF" },
      {
        property: "og:description",
        content: "Get in touch with the LEAF team.",
      },
    ],
  }),
  loader: () => loadPage("contact"),
  component: Page,
});

const channels = [
  {
    icon: Mail,
    title: "General Enquiries",
    body: "Questions about LEAF, our services, or platform features.",
  },
  {
    icon: LifeBuoy,
    title: "Customer Support",
    body: "Help with accounts, applications, subscriptions, or technical issues.",
  },
  {
    icon: Handshake,
    title: "Business Partnerships",
    body: "Strategic partnerships, collaborations, and business opportunities.",
  },
  {
    icon: Building2,
    title: "Enterprise Solutions",
    body: "Workforce management, recruitment outsourcing, and large-scale staffing.",
  },
  {
    icon: Newspaper,
    title: "Media Enquiries",
    body: "Press and media organizations may reach our communications team.",
  },
  {
    icon: Briefcase,
    title: "Career Opportunities",
    body: "Submit employment-related enquiries and applications.",
  },
  {
    icon: ShieldAlert,
    title: "Report Abuse or Fraud",
    body: "Fake job postings, impersonation, or policy violations. All reports are confidential.",
  },
];

function ContactPage() {
  // Icons stay in their original order; titles and text are editable
  const cards = pairs(useContent("contact").cards).map(([title, body], i) => ({ icon: channels[i]?.icon ?? Mail, title, body }));
  const [sending, setSending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setSending(true);
    if (await submitContact(form, "Contact")) {
      form.reset();
      toast.success("Thanks — your message has been received.");
    }
    setSending(false);
  }

  return (
    <SiteLayout>
      <PageHero
        eyebrow="Contact"
        title={
          <>
            We're <span className="text-gradient-leaf">here to help.</span>
          </>
        }
        description="Whether you're a job seeker, employer, business partner, or enterprise customer, our team is ready to assist. We value every enquiry and strive to provide timely, professional support."
      />

      <section className="container-leaf py-16 grid lg:grid-cols-[1.1fr_1fr] gap-10">
        <form
          id="contact-form" onSubmit={onSubmit}
          className="rounded-3xl bg-card border border-border p-8 md:p-10 space-y-5"
        >
          <h2 className="font-display text-2xl">Send us a message</h2>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          <div className="grid sm:grid-cols-2 gap-5">
            <Field label="Full name" name="name" required />
            <Field label="Work email" name="email" type="email" required />
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            <Field label="Company" name="company" />
            <Field label="Team size" name="size" placeholder="e.g. 50–200" />
          </div>
          <div>
            <label className="text-sm font-medium">How can we help?</label>
            <textarea
              name="message"
              required
              rows={5}
              className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring resize-none"
              placeholder="Tell us about your team and what you're looking for…"
            />
          </div>
          <Captcha />
          <Button type="submit" variant="hero" size="lg" disabled={sending}>
            {sending ? "Sending…" : <>Send message <Send className="h-4 w-4" /></>}
          </Button>
        </form>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-6 flex items-start gap-4">
            <div className="h-10 w-10 grid place-items-center rounded-xl bg-leaf-mint text-leaf-deep shrink-0">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <p className="font-display text-lg">Support hours</p>
              <p className="text-sm text-muted-foreground mt-1">
                Monday to Friday · 9:00 AM – 6:00 PM (local business hours).
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                We aim to respond to all enquiries within reasonable timeframes.
              </p>
            </div>
          </div>
          <div className="rounded-2xl gradient-leaf text-primary-foreground p-6">
            <p className="text-xs uppercase tracking-wider opacity-80">Corporate</p>
            <p className="mt-2 font-display text-xl">4GO Technology LTD</p>
            <p className="mt-2 text-sm opacity-85">
              LEAF is a product of 4GO Technology LTD. Additional corporate information and office
              details will be published as the company expands.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <p className="font-display text-lg">Need self-service?</p>
            <p className="text-sm text-muted-foreground mt-1">
              Browse guides or submit a structured request.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm"><Link to="/help">Help Center</Link></Button>
              <Button asChild variant="outline" size="sm"><Link to="/faq">FAQ</Link></Button>
              <Button asChild variant="outline" size="sm"><Link to="/support">Support Center</Link></Button>
            </div>
          </div>
        </aside>
      </section>

      <section className="container-leaf pb-24">
        <h2 className="font-display text-3xl">Contact channels</h2>
        <p className="mt-2 text-muted-foreground max-w-2xl text-sm">
          Reach the right team directly. Use the form above and say which team you need.
        </p>
        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {cards.map((c) => (
            <div key={c.title} className="rounded-2xl border border-border bg-card p-6">
              <div className="h-10 w-10 grid place-items-center rounded-xl bg-leaf-mint text-leaf-deep">
                <c.icon className="h-4 w-4" />
              </div>
              <p className="mt-4 font-display text-lg">{c.title}</p>
              <p className="mt-2 text-sm text-muted-foreground">{c.body}</p>
              <a
                href="#contact-form"
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
              >
                <Mail className="h-4 w-4" /> Send a message
              </a>
            </div>
          ))}
        </div>
      </section>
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
  return built && !original.original ? <BlockPage blocks={built.blocks} /> : <ContactPage />;
}
