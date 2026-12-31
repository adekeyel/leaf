import { useEffect, useRef } from "react";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;
const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** Cloudflare Turnstile. Shows nothing until a site key is configured. */
export function Captcha() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!SITE_KEY) return;
    if (!document.querySelector(`script[src="${SRC}"]`)) {
      document.head.append(Object.assign(document.createElement("script"), { src: SRC, async: true }));
    }
    let id: string | undefined;
    const timer = setInterval(() => {
      const t = (window as any).turnstile;
      if (t && ref.current) { clearInterval(timer); id = t.render(ref.current, { sitekey: SITE_KEY }); }
    }, 200);
    return () => { clearInterval(timer); if (id) (window as any).turnstile?.remove(id); };
  }, []);
  return <div ref={ref} />;
}
