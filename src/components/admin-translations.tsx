import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/plans";

export function AdminTranslations() {
  const [lines, setLines] = useState<string | null>(null);
  useEffect(() => {
    void db.from("site_content").select("data").eq("key", "lang:fr").maybeSingle()
      .then(({ data, error }: any) => (error ? toast.error(error.message) : setLines(data?.data?.lines ?? "")));
  }, []);
  if (lines === null) return null;
  const save = async () => {
    const { error } = await db.from("site_content").upsert({ key: "lang:fr", data: { lines } });
    if (error) toast.error(error.message); else toast.success("French translations saved.");
  };
  return (
    <div className="mt-8 rounded-xl border border-border bg-card p-5">
      <h2 className="text-lg">French translations</h2>
      <p className="mb-2 text-sm text-muted-foreground">Add or correct wording, one per line: English text = French text. The English must match the screen exactly.</p>
      <textarea rows={8} aria-label="French translations" value={lines} onChange={(e) => setLines(e.target.value)} className="w-full rounded-md border border-input bg-background p-2 text-sm" />
      <Button className="mt-2" variant="hero" onClick={() => void save()}>Save translations</Button>
    </div>
  );
}
