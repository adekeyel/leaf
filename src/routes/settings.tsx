import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { fetchMyProfile, updateMyProfile, type ProfileRow } from "@/lib/profile";
import { PLAN_LABEL, isProTier, type PlanTier } from "@/lib/plan";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — LEAF" },
      { name: "description", content: "Manage your LEAF account, notifications, privacy and plan." },
      { property: "og:title", content: "Settings — LEAF" },
      { property: "og:description", content: "Manage your LEAF account, notifications, privacy and plan." },
    ],
  }),
  component: SettingsPage,
});

const NOTIFICATION_KEYS = [
  { key: "job_matches", label: "New job matches" },
  { key: "application_updates", label: "Application status updates" },
  { key: "recruiter_messages", label: "Messages from recruiters" },
] as const;

const PRIVACY_KEYS = [
  { key: "ai_cv_summary", label: "Allow AI to summarise my CV", fallback: true },
] as const;

type Prefs = Record<string, boolean>;

function SettingsPage() {
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [timezone, setTimezone] = useState("");
  const [language, setLanguage] = useState("");
  const [currency, setCurrency] = useState("");
  const [notifications, setNotifications] = useState<Prefs>({});
  const [privacy, setPrivacy] = useState<Prefs>({});
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    const load = async () => {
      const p = (await fetchMyProfile()) as (ProfileRow & {
        timezone?: string | null;
        language?: string | null;
        currency?: string | null;
        notification_prefs?: Prefs;
        privacy_prefs?: Prefs;
        subscription_tier?: PlanTier;
      }) | null;
      setProfile(p);
      setTimezone(p?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? "");
      setLanguage(p?.language === "fr" ? "fr" : "en");
      setCurrency(p?.currency ?? "USD");
      setNotifications(p?.notification_prefs ?? {});
      setPrivacy(p?.privacy_prefs ?? {});
      setLoading(false);
    };
    void load();
  }, []);

  const tier = ((profile as unknown as { subscription_tier?: PlanTier } | null)?.subscription_tier ?? "free") as PlanTier;

  const savePrefs = async (patch: Record<string, unknown>) => {
    setSaving(true);
    try {
      await updateMyProfile(patch as never);
      toast.success("Settings saved.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  };

  const toggleNotification = (key: string, value: boolean) => {
    const next = { ...notifications, [key]: value };
    setNotifications(next);
    void savePrefs({ notification_prefs: next });
  };

  const togglePrivacy = (key: string, value: boolean) => {
    const next = { ...privacy, [key]: value };
    setPrivacy(next);
    void savePrefs({ privacy_prefs: next });
  };

  const updatePassword = async () => {
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) toast.error(error.message);
    else {
      setNewPassword("");
      toast.success("Password updated.");
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Settings" description="Manage your account, notifications and privacy.">
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading settings…</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Settings" description="Manage your account, notifications and privacy.">
      <Tabs defaultValue="account" className="max-w-3xl">
        <TabsList>
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="privacy">Privacy</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
        </TabsList>

        <TabsContent value="account" className="mt-6 space-y-6">
          <Card title="Account">
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label>Email</Label><Input className="mt-1.5" value={profile?.email ?? ""} readOnly /></div>
              <div><Label>Full name</Label><Input className="mt-1.5" value={profile?.full_name ?? ""} readOnly /></div>
              <div><Label>Language</Label><select className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={language} onChange={(e) => setLanguage(e.target.value)}><option value="en">English</option><option value="fr">Français</option></select></div>
              <div><Label>Timezone</Label><select className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={timezone} onChange={(e) => setTimezone(e.target.value)}>{Intl.supportedValuesOf("timeZone").map((z) => <option key={z}>{z}</option>)}</select></div>
              <div><Label>Currency</Label><select className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={currency} onChange={(e) => setCurrency(e.target.value)}>{["NGN", "USD", "GBP", "EUR"].map((c) => <option key={c}>{c}</option>)}</select></div>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <Button variant="hero" disabled={saving} onClick={() => void savePrefs({ language, timezone, currency }).then(() => setTimeout(() => window.location.reload(), 800))}>
                {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}Save changes
              </Button>
              <Button asChild variant="outline"><Link to="/profile">Edit full profile</Link></Button>
            </div>
          </Card>
          <Card title="Password">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>New password</Label>
                <Input className="mt-1.5" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </div>
            </div>
            <Button variant="hero" className="mt-4" onClick={() => void updatePassword()}>Update password</Button>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="mt-6 space-y-3">
          <Card title="Email notifications">
            {NOTIFICATION_KEYS.map((n) => (
              <div key={n.key} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                <span className="text-sm">{n.label}</span>
                <Switch checked={notifications[n.key] ?? true} onCheckedChange={(v) => toggleNotification(n.key, v)} />
              </div>
            ))}
          </Card>
        </TabsContent>

        <TabsContent value="privacy" className="mt-6 space-y-3">
          <Card title="Privacy">
            {PRIVACY_KEYS.map((p) => (
              <div key={p.key} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                <span className="text-sm">{p.label}</span>
                <Switch checked={privacy[p.key] ?? p.fallback} onCheckedChange={(v) => togglePrivacy(p.key, v)} />
              </div>
            ))}
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="mt-6">
          <Card title="Plan">
            <p className="text-sm text-muted-foreground">
              You're on the <strong className="text-foreground">{PLAN_LABEL[tier]}</strong> plan.
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              {isProTier(tier)
                ? "LEAF AI tools — CV builder, cover letters, interview practice and coaching — are unlocked on your account."
                : "Upgrade to Pro to unlock the AI Studio: CV builder, cover letters, interview practice and career coaching."}
            </p>
            {!isProTier(tier) && (
              <Button asChild variant="hero" className="mt-4"><Link to="/pricing">See plans</Link></Button>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <h2 className="text-lg font-display font-semibold mb-4">{title}</h2>
      {children}
    </div>
  );
}
