import { useLocation } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { collectText } from "@/lib/page-text";
import { db } from "@/lib/plans";

/** Shows the admin's replacement wording on a public page. */
export function EditableText({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const path = useLocation({ select: (l) => l.pathname });

  useEffect(() => {
    // The admin editor loads pages with ?original=1 to read the built-in wording
    if (new URLSearchParams(window.location.search).has("original")) return;
    let observer: MutationObserver | undefined;
    let cancelled = false;
    void db.from("site_content").select("data").eq("key", `text:${path}`).maybeSingle()
      .then(({ data }: { data: { data: Record<string, string> } | null }) => {
        const root = ref.current;
        if (cancelled || !root || !data) return;
        const apply = () => collectText(root).forEach((t) => Object.hasOwn(data.data, t.key) && t.set(data.data[t.key]));
        apply();
        observer = new MutationObserver(apply);
        observer.observe(root, { childList: true, subtree: true, characterData: true });
      });
    return () => { cancelled = true; observer?.disconnect(); };
  }, [path]);

  return <div ref={ref} data-editable className="contents">{children}</div>;
}
