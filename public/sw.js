// Runs in the background and shows LEAF alerts, even when the site is closed.
self.addEventListener("push", (event) => {
  event.waitUntil((async () => {
    const sub = await self.registration.pushManager.getSubscription();
    let m = {};
    try {
      const res = await fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ read: sub.endpoint }) });
      m = await res.json();
    } catch { /* show a general alert */ }
    await self.registration.showNotification(m.title || "LEAF", {
      body: m.body || "You have a new notification.",
      icon: "/icon-192.png",
      data: m.link || "/notifications",
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data, self.location.origin);
  if (url.origin === self.location.origin) event.waitUntil(self.clients.openWindow(url.href));
});
