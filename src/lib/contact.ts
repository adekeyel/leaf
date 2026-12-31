import { toast } from "sonner";
import { sendContact } from "@/lib/contact.functions";

/** Sends a contact or support form. Returns true once it is stored. */
export async function submitContact(form: HTMLFormElement, source: string): Promise<boolean> {
  const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
  if (f.website) return true; // hidden field only bots fill in
  const extra = [f.company, f.size, f.category, f.priority].filter(Boolean).join(" · ");
  try {
    await sendContact({ data: {
      name: f.name, email: f.email, message: f.message,
      subject: extra ? `${source}: ${extra}` : source,
      token: f["cf-turnstile-response"] ?? "",
    } });
    return true;
  } catch (e) {
    toast.error(`Your message was not sent. ${e instanceof Error ? e.message : ""}`);
    return false;
  } finally {
    (window as any).turnstile?.reset(); // each check can be used once
  }
}
