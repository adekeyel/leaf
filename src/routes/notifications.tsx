import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/dashboard-layout";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { fetchNotifications, markAllRead, markRead, type AppNotification } from "@/lib/notifications";

export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — LEAF" },
      { name: "description", content: "Application updates, interview invites, offers and LEAF announcements." },
      { property: "og:title", content: "Notifications — LEAF" },
      { property: "og:description", content: "Your LEAF activity feed: applications, interviews, offers and announcements." },
    ],
  }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setItems(await fetchNotifications());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load notifications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  return (
    <DashboardLayout
      title="Notifications"
      description="Application updates, interview invites, offers and platform announcements."
      actions={
        <Button
          variant="outline"
          onClick={async () => {
            if (!user) return;
            await markAllRead(user.id);
            await load();
          }}
        >
          <CheckCheck className="mr-1.5 h-4 w-4" /> Mark all read
        </Button>
      }
    >
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={Bell} title="Nothing here yet" description="Updates about your activity on LEAF will appear here." />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-5 ${n.read_at ? "border-border bg-card" : "border-primary/40 bg-primary/5"}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium truncate">{n.title}</p>
                    <Badge variant="outline" className="capitalize">{n.type}</Badge>
                  </div>
                  {n.body && <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>}
                  <p className="mt-2 text-xs text-muted-foreground">{new Date(n.created_at).toLocaleString()}</p>
                </div>
                {!n.read_at && n.user_id && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => { await markRead(n.id); await load(); }}
                  >
                    Mark read
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
