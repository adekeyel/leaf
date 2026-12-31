import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BarChart3, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { DashboardLayout, StatCard } from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { fetchMyPlan, isProTier } from "@/lib/plan";
import { aiRecruitmentInsights } from "@/lib/ai.functions";
import { formatMoney } from "@/lib/workforce";
import { APPLICATION_STAGES, STAGE_LABELS, normalizeStage } from "@/lib/pipeline";

export const Route = createFileRoute("/company/analytics")({
  head: () => ({
    meta: [
      { title: "Recruitment analytics — LEAF for employers" },
      { name: "description", content: "Hiring funnel, conversion, payroll spend and AI insights for your company on LEAF." },
      { property: "og:title", content: "Recruitment analytics — LEAF" },
      { property: "og:description", content: "Track your hiring funnel, conversion rates and payroll spend on LEAF." },
    ],
  }),
  component: AnalyticsPage,
});

type Insights = {
  headline: string;
  insights: string[];
  bottlenecks: string[];
  risk_flags: string[];
  actions: string[];
};

function AnalyticsPage() {
  const { user } = useAuth();
  const runInsights = useServerFn(aiRecruitmentInsights);
  const [loading, setLoading] = useState(true);
  const [pro, setPro] = useState(false);
  const [stats, setStats] = useState({
    jobs: 0, published: 0, applications: 0, interviews: 0, offers: 0, hires: 0,
    employees: 0, payroll: 0, commission: 0, currency: "USD",
  });
  const [funnel, setFunnel] = useState<Record<string, number>>({});
  const [insights, setInsights] = useState<Insights | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const uid = user.id;
      const [jobs, apps, interviews, offers, employees, runs, plan] = await Promise.all([
        supabase.from("jobs").select("id,status").eq("employer_id", uid),
        supabase.from("applications").select("id,status,jobs!inner(employer_id)").eq("jobs.employer_id", uid),
        supabase.from("interviews").select("id").eq("employer_id", uid),
        supabase.from("offers").select("id,status").eq("employer_id", uid),
        supabase.from("employees").select("id").eq("company_id", uid),
        supabase.from("payroll_runs").select("total_gross,total_commission,currency").eq("company_id", uid),
        fetchMyPlan(),
      ]);
      if (cancelled) return;
      const jobRows = jobs.data ?? [];
      const appRows = apps.data ?? [];
      const offerRows = offers.data ?? [];
      const runRows = runs.data ?? [];
      const counts: Record<string, number> = {};
      for (const st of APPLICATION_STAGES) counts[st] = 0;
      for (const a of appRows) {
        const key = normalizeStage(a.status as string);
        counts[key] = (counts[key] ?? 0) + 1;
      }
      setFunnel(counts);
      setStats({
        jobs: jobRows.length,
        published: jobRows.filter((j) => j.status === "published").length,
        applications: appRows.length,
        interviews: (interviews.data ?? []).length,
        offers: offerRows.length,
        hires: offerRows.filter((o) => o.status === "accepted").length,
        employees: (employees.data ?? []).length,
        payroll: runRows.reduce((sum: number, r: { total_gross: number | null; total_commission: number | null }) => sum + Number(r.total_gross ?? 0), 0),
        commission: runRows.reduce((sum: number, r: { total_gross: number | null; total_commission: number | null }) => sum + Number(r.total_commission ?? 0), 0),
        currency: runRows[0]?.currency ?? "USD",
      });
      setPro(isProTier(plan));
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  const conversion = stats.applications > 0 ? Math.round((stats.hires / stats.applications) * 100) : 0;
  const interviewRate = stats.applications > 0 ? Math.round((stats.interviews / stats.applications) * 100) : 0;
  const maxFunnel = Math.max(1, ...Object.values(funnel));

  const generate = async () => {
    setAiBusy(true);
    try {
      setInsights((await runInsights()) as Insights);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "AI insights failed");
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <DashboardLayout role="company" title="Analytics" description="Hiring funnel, conversion and workforce spend across your company.">
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Crunching your data…
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard label="Live jobs" value={String(stats.published)} hint={`${stats.jobs} total posted`} icon={BarChart3} />
            <StatCard label="Applications" value={String(stats.applications)} hint={`${interviewRate}% reach interview`} />
            <StatCard label="Offers" value={String(stats.offers)} hint={`${stats.hires} accepted`} />
            <StatCard label="Employees" value={String(stats.employees)} hint="Under management" />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="font-display text-lg">Hiring funnel</h2>
              <div className="mt-4 space-y-3">
                {APPLICATION_STAGES.map((st) => (
                  <div key={st}>
                    <div className="flex justify-between text-sm">
                      <span>{STAGE_LABELS[st]}</span>
                      <span className="text-muted-foreground">{funnel[st] ?? 0}</span>
                    </div>
                    <Progress className="mt-1.5" value={((funnel[st] ?? 0) / maxFunnel) * 100} />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="font-display text-lg">Workforce & payroll</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Total payroll processed</dt><dd className="font-medium">{formatMoney(stats.payroll, stats.currency)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">LEAF staffing commission</dt><dd className="font-medium">{formatMoney(stats.commission, stats.currency)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Application → hire conversion</dt><dd className="font-medium">{conversion}%</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Interviews scheduled</dt><dd className="font-medium">{stats.interviews}</dd></div>
              </dl>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg">AI recruitment insights</h2>
                <p className="text-sm text-muted-foreground">LEAF AI reviews your funnel for bottlenecks and risk signals.</p>
              </div>
              <Button variant="hero" disabled={aiBusy || !pro} onClick={() => void generate()}>
                {aiBusy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1.5 h-4 w-4" />}
                Generate insights
              </Button>
            </div>
            {!pro && (
              <p className="mt-3 text-sm text-muted-foreground">
                AI insights are part of the Pro plan. Upgrade to unlock them.
              </p>
            )}
            {insights && (
              <div className="mt-5 space-y-4">
                <p className="font-medium">{insights.headline}</p>
                {([
                  ["Insights", insights.insights],
                  ["Bottlenecks", insights.bottlenecks],
                  ["Risk flags", insights.risk_flags],
                  ["Recommended actions", insights.actions],
                ] as const).map(([label, list]) => (
                  list?.length ? (
                    <div key={label}>
                      <Badge variant="outline">{label}</Badge>
                      <ul className="mt-2 space-y-1 text-sm text-muted-foreground list-disc pl-5">
                        {list.map((item) => <li key={item}>{item}</li>)}
                      </ul>
                    </div>
                  ) : null
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
