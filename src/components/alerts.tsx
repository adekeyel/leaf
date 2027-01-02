import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/plans";

const KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

async function subscribe(userId: string) {
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const bytes = Uint8Array.from(atob(KEY!.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes }));
  // A shared device moves to whoever signed in last
  const { error } = await db.from("push_subscriptions").upsert({ endpoint: sub.endpoint, user_id: userId });
  if (error) throw new Error(error.message);
}

/** Pop-ups while the site is open, and the invitation to turn on phone alerts. */
export function Alerts() {
  const { user } = useAuth();
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    if (KEY && "serviceWorker" in navigator && "PushManager" in window) {
      if (Notification.permission === "granted") void subscribe(user.id).catch(() => {});
      else if (Notification.permission === "default" && !localStorage.getItem("leaf-alerts-later")) setAsk(true);
    }
    let since = new Date().toISOString();
    const timer = setInterval(async () => {
      const { data } = await db.from("notifications").select("title,body,link,created_at").gt("created_at", since).order("created_at");
      for (const n of data ?? []) {
        since = n.created_at;
        toast(n.title, { description: n.body, duration: 10000, ...(n.link?.startsWith("/") ? { action: { label: "Open", onClick: () => window.location.assign(n.link) } } : {}) });
      }
    }, 45000);
    return () => clearInterval(timer);
  }, [user?.id]);

  if (!ask || !user) return null;
  const allow = async () => {
    setAsk(false);
    try {
      if ((await Notification.requestPermission()) !== "granted") return;
      await subscribe(user.id);
      toast.success("Phone alerts are on.");
    } catch { toast.error("Alerts could not be turned on in this browser."); }
  };
  return (
    <div role="dialog" aria-label="Turn on alerts" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-sm rounded-2xl border border-border bg-card p-5 shadow-xl">
      <p className="font-semibold">Get job alerts on this device</p>
      <p className="mt-1 text-sm text-muted-foreground">We will notify you about matching jobs and updates, even when LEAF is closed.</p>
      <div className="mt-3 flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => { localStorage.setItem("leaf-alerts-later", "1"); setAsk(false); }}>Not now</Button>
        <Button size="sm" variant="hero" onClick={() => void allow()}>Turn on</Button>
      </div>
    </div>
  );
}
