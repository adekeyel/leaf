import { Captcha } from "@/components/captcha";
import { useState } from "react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site-layout";
import { Widget } from "@/components/widgets";
import { Button } from "@/components/ui/button";
import { rows, safeUrl, type Block } from "@/lib/blocks";
import { submitContact } from "@/lib/contact";

/** *words between asterisks* are shown in the accent colour. */
const accent = (s: string) => s.split("*").map((part, i) => (i % 2 ? <span key={i} className="text-primary">{part}</span> : part));

function ContactForm() {
  const [busy, setBusy] = useState(false);
  const box = "w-full rounded-md border border-input bg-background p-3 text-sm";
  return (
    <form id="contact-form" className="mt-6 grid max-w-2xl gap-3" onSubmit={async (e) => {
      e.preventDefault(); const form = e.currentTarget; setBusy(true);
      if (await submitContact(form, "Contact")) { form.reset(); toast.success("Thanks — your message has been received."); }
      setBusy(false);
    }}>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <input name="name" required aria-label="Full name" placeholder="Full name" className={box} />
      <input name="email" type="email" required aria-label="Email" placeholder="Email" className={box} />
      <textarea name="message" required rows={5} aria-label="Message" placeholder="How can we help?" className={box} />
      <Captcha />
      <Button variant="hero" disabled={busy}>Send message</Button>
    </form>
  );
}

export function Blocks({ blocks, first = false }: { blocks: Block[]; first?: boolean }) {
  return (
    <>
      {blocks.map((b, i) => (
        <section key={b.id} className={i % 2 ? "bg-muted/40" : ""}>
          <div className="container-leaf py-14">
            {b.title && (first && i === 0 ? <h1 className="text-4xl md:text-5xl">{accent(b.title)}</h1> : <h2 className="text-3xl">{accent(b.title)}</h2>)}
            {b.text && <p className="mt-3 max-w-3xl whitespace-pre-line text-muted-foreground">{b.text}</p>}
            {safeUrl(b.image) && <img src={b.image} alt={b.title.replaceAll("*", "")} className="mt-6 max-h-[28rem] w-full rounded-2xl object-cover" />}
            {b.cards && (
              <div className={`mt-8 grid gap-4 ${b.collapsible ? "max-w-3xl" : "md:grid-cols-3"}`}>
                {rows(b.cards).map(([title, text, link], n) => b.collapsible ? (
                  <details key={n} className="rounded-xl border border-border bg-card p-4"><summary className="cursor-pointer font-medium">{title}</summary><p className="mt-2 text-sm text-muted-foreground">{text}</p></details>
                ) : (
                  <div key={n} className="rounded-xl border border-border bg-card p-5">
                    <h3 className="text-lg">{title}</h3><p className="mt-1 text-sm text-muted-foreground">{text}</p>
                    {safeUrl(link) && <a href={link} className="mt-3 inline-block text-sm font-medium text-primary">Learn more</a>}
                  </div>
                ))}
              </div>
            )}
            {b.buttons && <div className="mt-6 flex flex-wrap gap-3">{rows(b.buttons).map(([label, link], n) => safeUrl(link) && <Button key={n} asChild variant={n ? "outline" : "hero"}><a href={link}>{label}</a></Button>)}</div>}
            {b.form && <ContactForm />}
            <Widget name={b.widget} />
          </div>
        </section>
      ))}
    </>
  );
}

export function BlockPage({ blocks }: { blocks: Block[] }) {
  return (
    <SiteLayout>
      <Blocks blocks={blocks} first />
    </SiteLayout>
  );
}
