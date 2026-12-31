import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Briefcase, FileText, Calendar, Sparkles, TrendingUp } from "lucide-react";
import { DashboardLayout, StatCard } from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/empty-state";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { fetchMyProfile, type ProfileRow } from "@/lib/profile";
import { isProTier, type PlanTier } from "@/lib/plan";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Your dashboard — LEAF" },
      { name: "description", content: "Track applications, interviews and AI job matches on LEAF." },
      { property: "og:title", content: "Your dashboard — LEAF" },
      { property: "og:description", content: "Track applications, interviews and AI job matches on LEAF." },
    ],
  }),
  component: TalentDashboard,
});

function firstName(name?: string) {
  if (!name) return "there";
  return name.trim().split(/\s+/)[0] ?? "there";
}

type JobRow = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  type: string | null;
  salary: string | null;
  tags: string[];
};

function strengthOf(p: ProfileRow | null) {
  if (!p) return { pct: 0, items: [] as Array<{ label: string; done: boolean }> };
  const items = [
    { label: "Account created", done: true },
    { label: "Headline & bio", done: Boolean(p.headline && p.bio) },
    { label: "Skills added", done: (p.skills ?? []).length > 0 },
    { label: "CV uploaded", done: Boolean(p.cv_url) },
    { label: "Location & availability", done: Boolean(p.location && p.open_to) },
  ];
  const pct = Math.round((items.filter((i) => i.done).length / items.length) * 100);
  return { pct, items };
}

function TalentDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [tier, setTier] = useState<PlanTier>("free");
  const [stats, setStats] = useState({ applications: 0, interviews: 0, offers: 0 });
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (!user?.id) return;
      const [p, apps, ivs, recs] = await Promise.all([
        fetchMyProfile(),
        supabase.from("applications").select("id,status").eq("applicant_id", user.id),
        supabase.from("interviews").select("id,status").eq("candidate_id", user.id),
        supabase
          .from("jobs")
          .select("id,title,company,location,type,salary,tags")
          .eq("status", "published")
          .order("created_at", { ascending: false })
          .limit(5),
      ]);
      if (!alive) return;
      setProfile(p);
      setTier(((p as unknown as { subscription_tier?: PlanTier })?.subscription_tier ?? "free") as PlanTier);
      setStats({
        applications: (apps.data ?? []).filter((a) => a.status !== "rejected").length,
        interviews: (ivs.data ?? []).filter((i) => i.status !== "cancelled").length,
        offers: (apps.data ?? []).filter((a) => a.status === "offer").length,
      });
      setJobs((recs.data ?? []) as JobRow[]);
      setLoading(false);
    };
    void load();
    return () => {
      alive = false;
    };
  }, [user?.id]);

  const strength = strengthOf(profile);

  return (
    <DashboardLayout
      role="talent"
      title={`Welcome back, ${firstName(profile?.full_name ?? user?.name)}`}
      description="Here's what's growing in your career today."
    >
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active applications"
          value={String(stats.applications)}
          hint={stats.applications ? "In progress" : "Apply to your first role"}
          icon={FileText}
        />
        <StatCard label="Offers" value={String(stats.offers)} hint={stats.offers ? "Congratulations" : "None yet"} icon={TrendingUp} />
        <StatCard
          label="Interviews scheduled"
          value={String(stats.interviews)}
          hint={stats.interviews ? "Check your calendar" : "None yet"}
          icon={Calendar}
        />
        <StatCard
          label="Plan"
          value={isProTier(tier) ? "Pro" : "Free"}
          hint={isProTier(tier) ? "AI tools unlocked" : "Upgrade for AI tools"}
          icon={Sparkles}
        />
      </div>

      <div className="mt-8 grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          {loading ? (
            <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">Loading roles…</div>
          ) : jobs.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No live roles yet"
              description="As soon as verified employers publish roles, they'll appear here — matched to your profile."
              action={
                <div className="flex gap-2">
                  <Button asChild variant="hero"><Link to="/profile">Complete profile</Link></Button>
                  <Button asChild variant="outline"><Link to="/jobs">Browse jobs</Link></Button>
                </div>
              }
            />
          ) : (
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl">Latest roles for you</h2>
                <Button asChild variant="ghost" size="sm"><Link to="/jobs">View all</Link></Button>
              </div>
              <ul className="mt-4 divide-y divide-border">
                {jobs.map((j) => (
                  <li key={j.id} className="py-4 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <Link to="/jobs/$jobId" params={{ jobId: j.id }} className="font-medium hover:text-primary">
                        {j.title}
                      </Link>
                      <p className="text-sm text-muted-foreground truncate">
                        {[j.company, j.location, j.type].filter(Boolean).join(" • ") || "—"}
                      </p>
                    </div>
                    {j.salary && <span className="text-sm text-muted-foreground whitespace-nowrap">{j.salary}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="text-xl">Profile strength</h2>
          <p className="text-sm text-muted-foreground mt-1">Complete your profile to unlock better matches.</p>
          <div className="mt-4">
            <div className="flex items-center justify-between text-sm">
              <span>Overall</span>
              <span className="font-medium">{strength.pct}%</span>
            </div>
            <Progress value={strength.pct} className="mt-2" />
          </div>
          <ul className="mt-5 space-y-3 text-sm">
            {strength.items.map((i) => (
              <li key={i.label} className="flex items-center justify-between">
                <span>{i.label}</span>
                <span className={i.done ? "text-primary" : "text-muted-foreground"}>{i.done ? "Done" : "Pending"}</span>
              </li>
            ))}
          </ul>
          <Button asChild className="w-full mt-5" variant="hero"><Link to="/profile">Complete profile</Link></Button>
        </div>
      </div>
    </DashboardLayout>
  );
}
