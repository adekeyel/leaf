import { useEffect, useState } from "react";
import { Area, AreaChart, Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { db, naira } from "@/lib/plans";

type Row = { created_at: string };
type Props = {
  profiles: Array<Row & { account_type: string; subscription_tier: string }>;
  jobs: Array<Row & { status: string }>;
  apps: Array<Row & { status: string }>;
};
const COLORS = ["var(--primary)", "#d99a2b", "#3b7ea1", "#b5563c", "#7a6fa8", "#8a9a8e"];
const days = Array.from({ length: 30 }, (_, i) => new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10));
const daily = <T,>(rows: T[], date: (r: T) => string, value: (r: T) => number = () => 1) =>
  days.map((d) => ({ day: d.slice(5), value: rows.filter((r) => date(r)?.startsWith(d)).reduce((s, r) => s + value(r), 0) }));
const group = <T,>(rows: T[], key: (r: T) => string) =>
  Object.entries(rows.reduce<Record<string, number>>((m, r) => ({ ...m, [key(r)]: (m[key(r)] ?? 0) + 1 }), {})).map(([name, value]) => ({ name, value }));

function Panel({ title, children }: { title: string; children: React.ReactElement }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="text-sm font-semibold mb-3">{title}</h2>
      <div className="h-56"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>
    </section>
  );
}

export function AdminOverview({ profiles, jobs, apps }: Props) {
  const [paid, setPaid] = useState<Array<{ amount: number; paid_at: string }>>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    void db.from("payments").select("amount,paid_at").eq("status", "paid").then(({ data, error }: any) => { setPaid(data ?? []); setError(error?.message ?? ""); });
  }, []);
  const axis = <><XAxis dataKey="day" fontSize={11} tickLine={false} interval={6} /><YAxis fontSize={11} width={40} allowDecimals={false} /><Tooltip /></>;
  const trend = (data: object[], color: string) => (
    <AreaChart data={data}>{axis}<Area dataKey="value" stroke={color} fill={color} fillOpacity={0.15} strokeWidth={2} /></AreaChart>
  );
  const pie = (data: Array<{ name: string; value: number }>) => (
    <PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} label>{data.map((d, i) => <Cell key={d.name} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart>
  );
  const stats = [
    ["Revenue", naira(paid.reduce((s, p) => s + Number(p.amount), 0)), `${paid.length} payments`],
    ["Users", profiles.length, `${profiles.filter((p) => p.account_type === "company").length} companies`],
    ["Paid accounts", profiles.filter((p) => p.subscription_tier !== "free").length, "Pro and Enterprise"],
    ["Live jobs", jobs.filter((j) => j.status === "published").length, `${jobs.length} total`],
    ["Applications", apps.length, "All time"],
  ];
  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-destructive">Revenue unavailable: {error}</p>}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-px rounded-xl border border-border bg-border overflow-hidden">
        {stats.map(([label, value, hint]) => (
          <div key={label} className="bg-card p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
            <p className="text-xs text-muted-foreground">{hint}</p>
          </div>
        ))}
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <Panel title="Revenue, last 30 days (₦)">{trend(daily(paid, (p) => p.paid_at, (p) => Number(p.amount)), COLORS[0])}</Panel>
        <Panel title="New users, last 30 days">{trend(daily(profiles, (p) => p.created_at), COLORS[2])}</Panel>
        <Panel title="Applications, last 30 days"><BarChart data={daily(apps, (a) => a.created_at)}>{axis}<Bar dataKey="value" fill={COLORS[1]} radius={3} /></BarChart></Panel>
        <Panel title="Accounts by plan">{pie(group(profiles, (p) => p.subscription_tier))}</Panel>
        <Panel title="Applications by stage">{pie(group(apps, (a) => a.status))}</Panel>
        <Panel title="Jobs by status">{pie(group(jobs, (j) => j.status))}</Panel>
      </div>
    </div>
  );
}
