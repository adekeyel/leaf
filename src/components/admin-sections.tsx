import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DEFAULTS, type Section } from "@/lib/content";
import { db } from "@/lib/plans";

const HELP: Record<string, string> = {
  stats: "One per line: figure | label",
  trust: "One per line",
  pillars: "Six cards, one per line: title | description",
  cards: "One card per line: title | text",
  columns: "## starts a column. Then one link per line: label | /address",
  questions: "## starts a group. Then Q: and A: lines.",
};

export function AdminSections() {
  const [section, setSection] = useState<Section>("home");
  const [values, setValues] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    setValues(null);
    void db.from("site_content").select("data").eq("key", section).maybeSingle().then(({ data, error }: any) => {
      // Stay empty on error, so saving can't overwrite earlier edits with the defaults
      if (error) toast.error(error.message);
      else setValues({ ...DEFAULTS[section], ...data?.data });
    });
  }, [section]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await db.from("site_content").upsert({ key: section, data: values });
    if (error) toast.error(error.message); else toast.success("Published to the site.");
  };
  const restore = async () => {
    if (!window.confirm("Discard your changes to this page and restore the original wording?")) return;
    const { error } = await db.from("site_content").delete().eq("key", section);
    if (error) toast.error(error.message); else setValues({ ...DEFAULTS[section] });
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {(["home", "faq", "contact", "footer"] as const).map((s) => (
          <Button key={s} variant={s === section ? "hero" : "outline"} onClick={() => setSection(s)}>{{ home: "Home page", faq: "FAQ", contact: "Contact cards", footer: "Footer" }[s]}</Button>
        ))}
      </div>
      {values && (
        <form onSubmit={save} className="rounded-xl border border-border bg-card p-5 grid gap-3">
          {Object.entries(values).map(([key, value]) => (
            <label key={key} className="text-sm font-medium grid gap-1 capitalize">
              {key.replaceAll("_", " ")}
              {HELP[key] && <span className="text-xs font-normal normal-case text-muted-foreground">{HELP[key]}</span>}
              <textarea rows={key === "questions" ? 24 : Math.max(2, value.split("\n").length)} value={value}
                onChange={(e) => setValues({ ...values, [key]: e.target.value })}
                className="w-full rounded-md border border-input bg-background p-2 text-sm font-normal normal-case" />
            </label>
          ))}
          <div className="flex justify-between gap-2"><Button type="button" variant="ghost" onClick={() => void restore()}>Restore original</Button><Button variant="hero">Save and publish</Button></div>
        </form>
      )}
    </div>
  );
}
