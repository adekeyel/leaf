import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/plans";

type Rates = Record<string, number>; // naira per one unit of each currency
const FOREIGN = ["USD", "GBP", "EUR"];
const loadRates = () => db.from("site_content").select("data").eq("key", "rates").maybeSingle();

/** A job's salary, followed by an estimate in the viewer's chosen currency. */
export function useSalary(job: any): string | null {
  const { user } = useAuth();
  const [mine, setMine] = useState<string>("");
  const [rates, setRates] = useState<Rates>({});
  useEffect(() => {
    if (!user?.id) return;
    void db.from("profiles").select("currency").eq("id", user.id).maybeSingle().then(({ data }: any) => setMine(data?.currency ?? ""));
    void loadRates().then(({ data }: any) => setRates(data?.data ?? {}));
  }, [user?.id]);
  if (!job?.salary) return null;
  const rate = (c: string) => (c === "NGN" ? 1 : rates[c]);
  const from = rate(job.salary_currency);
  const to = rate(mine);
  const amounts = [job.salary_min, job.salary_max].filter(Boolean);
  if (mine === job.salary_currency || !from || !to || !amounts.length) return job.salary;
  return `${job.salary} (about ${mine} ${amounts.map((n: number) => Math.round((n * from) / to).toLocaleString()).join(" - ")})`;
}

export function CurrencyRates() {
  const [rates, setRates] = useState<Record<string, string> | null>(null);
  useEffect(() => { void loadRates().then(({ data, error }: any) => error ? toast.error(error.message) : setRates(data?.data ?? {})); }, []);
  if (!rates) return null;
  const save = async () => {
    const data = Object.fromEntries(FOREIGN.filter((c) => Number(rates[c]) > 0).map((c) => [c, Number(rates[c])]));
    const { error } = await db.from("site_content").upsert({ key: "rates", data });
    if (error) toast.error(error.message); else toast.success("Exchange rates saved.");
  };
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4 text-sm">
      {FOREIGN.map((c) => (
        <label key={c} className="grid gap-1">Naira per 1 {c}
          <Input type="number" min={0} className="w-32" value={rates[c] ?? ""} onChange={(e) => setRates({ ...rates, [c]: e.target.value })} />
        </label>
      ))}
      <Button variant="outline" onClick={() => void save()}>Save rates</Button>
    </div>
  );
}
