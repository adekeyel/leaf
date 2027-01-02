import { useServerFn } from "@tanstack/react-start";
import { Copy, Download, UserCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { aiParseCvFile } from "@/lib/ai.functions";
import { useAuth } from "@/lib/auth";
import { makePdf, parseDoc, plainText, type Part } from "@/lib/doc";
import { updateMyProfile, uploadCv } from "@/lib/profile";

const LOOK: Record<Part["kind"], string> = {
  title: "text-2xl font-bold", heading: "mt-5 border-b border-border pb-1 text-lg font-semibold", sub: "mt-3 font-semibold",
  text: "mt-2 leading-relaxed", bullet: "ml-5 mt-1 list-item list-disc leading-relaxed",
};

export function AiDocument({ text, name, forProfile }: { text: string; name: string; forProfile?: boolean }) {
  const parse = useServerFn(aiParseCvFile);
  const { user, refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  if (!text) return null;
  const parts = parseDoc(text);

  const download = async () => {
    try {
      const url = URL.createObjectURL(await makePdf(parts));
      Object.assign(document.createElement("a"), { href: url, download: `${name}.pdf` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { toast.error("The PDF could not be created."); }
  };
  // Saves this document as the profile CV and fills the profile from it
  const useForProfile = async () => {
    if (!user || !window.confirm("Replace your profile CV and details with this one? Check it is accurate first.")) return;
    setBusy(true);
    try {
      const saved = await uploadCv(new File([await makePdf(parts)], `${name}.pdf`, { type: "application/pdf" }));
      const cv = await parse({ data: { text: plainText(parts) } });
      await updateMyProfile({
        cv_url: saved.path, cv_filename: saved.filename,
        ...(cv.headline ? { headline: cv.headline } : {}), ...(cv.bio ? { bio: cv.bio } : {}),
        ...(cv.skills?.length ? { skills: cv.skills } : {}), ...(cv.recent_employer ? { recent_employer: cv.recent_employer } : {}),
        ...(cv.years_experience ? { years_experience: Math.round(cv.years_experience) } : {}),
        ...(cv.phone ? { phone: cv.phone } : {}), ...(cv.location ? { location: cv.location } : {}),
      });
      await refresh();
      toast.success("Saved as your CV and your profile is filled in.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Your profile could not be updated.");
    } finally { setBusy(false); }
  };

  return (
    <div className="mt-5">
      <div className="mb-3 flex flex-wrap gap-2">
        <Button size="sm" variant="hero" onClick={() => void download()}><Download className="mr-1 h-4 w-4" />Download PDF</Button>
        <Button size="sm" variant="outline" onClick={() => { void navigator.clipboard.writeText(plainText(parts)); toast.success("Copied to clipboard"); }}><Copy className="mr-1 h-4 w-4" />Copy</Button>
        {forProfile && <Button size="sm" variant="outline" disabled={busy} onClick={() => void useForProfile()}><UserCheck className="mr-1 h-4 w-4" />{busy ? "Saving…" : "Use for my profile"}</Button>}
      </div>
      <article className="rounded-xl border border-border bg-card p-6 text-sm">
        {parts.map((p, i) => <div key={i} className={LOOK[p.kind]}>{p.text}</div>)}
      </article>
    </div>
  );
}
