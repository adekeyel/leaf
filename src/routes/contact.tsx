import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AddedSections } from "@/components/added-sections";
import { Captcha } from "@/components/captcha";
import { CONTACT } from "@/components/contact-details";
import { SiteLayout } from "@/components/site-layout";
import { Button } from "@/components/ui/button";
import { loadPage } from "@/lib/blocks";
import { submitContact } from "@/lib/contact";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — LEAF" },
      { name: "description", content: "Phone, email and office address for LEAF by 4GO Technology LTD." },
      { property: "og:title", content: "Contact — LEAF" },
      { property: "og:description", content: "Get in touch with the LEAF team." },
    ],
  }),
  loader: () => loadPage("contact"),
  component: Page,
});

function ContactPage() {
  const [sending, setSending] = useState(false);
  const box = "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm";

  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setSending(true);
    if (await submitContact(form, "Contact")) {
      form.reset();
      toast.success("Thanks — your message has been received.");
    }
    setSending(false);
  };

  const emails = [["General enquiries", CONTACT.info], ["Support and abuse reports", CONTACT.admin], ["Careers", CONTACT.careers]];
  const row = (Icon: typeof Mail, title: string, body: React.ReactNode) => (
    <div className="flex gap-4">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-background/10"><Icon className="h-5 w-5" /></span>
      <div className="min-w-0 text-sm"><h3 className="font-semibold">{title}</h3><div className="mt-1 space-y-1 opacity-85">{body}</div></div>
    </div>
  );

  return (
    <SiteLayout>
      <div className="container-leaf py-12 md:py-16">
        <h1 className="text-4xl">Contact us</h1>
        <p className="mt-2 text-muted-foreground">Send a message, call us or visit our office.</p>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-5">
          <form id="contact-form" onSubmit={send} className="grid gap-4 rounded-2xl border border-border bg-card p-6 lg:col-span-3">
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-medium">Full name<input name="name" required className={box} /></label>
              <label className="grid gap-1 text-sm font-medium">Email<input name="email" type="email" required className={box} /></label>
            </div>
            <label className="grid gap-1 text-sm font-medium">Topic
              <select name="category" className={box}>
                {["General enquiry", "Account support", "Careers", "Business partnership", "Report abuse or fraud"].map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium">Message<textarea name="message" required rows={6} className={box} /></label>
            <Captcha />
            <Button variant="hero" size="lg" disabled={sending}>{sending ? "Sending…" : "Send message"}</Button>
          </form>

          <aside className="space-y-6 rounded-2xl bg-foreground p-6 text-background lg:col-span-2">
            <h2 className="text-2xl">4GO Technology LTD</h2>
            {row(Phone, "Phone", <a href={`tel:${CONTACT.phone}`}>{CONTACT.phone}</a>)}
            {row(Mail, "Email", emails.map(([label, address]) => <p key={address}>{label}<br /><a href={`mailto:${address}`} className="break-all underline underline-offset-2">{address}</a></p>))}
            {row(MapPin, "Office", CONTACT.address)}
            {row(Clock, "Hours", "Monday to Friday, 9:00 AM – 6:00 PM")}
            <p className="border-t border-background/20 pt-4 text-xs opacity-75">CAC Reg. No. {CONTACT.cac}</p>
          </aside>
        </div>

        <p className="mt-6 text-sm text-muted-foreground">
          Looking for quick answers? Visit the <Link to="/help" className="text-primary">Help Center</Link> or <Link to="/faq" className="text-primary">FAQ</Link>.
        </p>
      </div>
    </SiteLayout>
  );
}

function Page() {
  const built = Route.useLoaderData();
  const original = Route.useSearch() as { original?: unknown };
  return <AddedSections.Provider value={built && !original.original ? built.blocks : []}><ContactPage /></AddedSections.Provider>;
}
