import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { dictionary, FRENCH } from "@/lib/french";
import { db } from "@/lib/plans";

/** Shows dates and times in the chosen timezone. */
function setTimezoneFormat(zone: string) {
  for (const name of ["toLocaleString", "toLocaleDateString", "toLocaleTimeString"] as const) {
    const original = Date.prototype[name];
    Date.prototype[name] = function (this: Date, locales?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions) {
      // A plain date (midnight UTC) must not slide to the day before
      const dateOnly = this.getTime() % 86_400_000 === 0;
      return original.call(this, locales, { timeZone: dateOnly ? "UTC" : zone, ...options });
    };
  }
}

/** Replaces known English labels. Names, job text and anything typed are left alone. */
function translate(words: Record<string, string>) {
  const done = new WeakMap<Node, string>();
  const apply = () => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const value = node.nodeValue ?? "";
      const key = value.trim();
      if (done.get(node) === value || !Object.hasOwn(words, key) || node.parentElement?.closest("textarea,script,style")) continue;
      const next = value.replace(key, () => words[key]);
      done.set(node, next);
      node.nodeValue = next;
    }
  };
  apply();
  document.documentElement.lang = "fr";
  new MutationObserver(apply).observe(document.body, { childList: true, subtree: true, characterData: true });
}

let applied = false;

export function Preferences() {
  const { user } = useAuth();
  useEffect(() => {
    if (!user?.id || applied) return;
    applied = true; // changing a preference reloads the page
    void db.from("profiles").select("language,timezone").eq("id", user.id).maybeSingle().then(async ({ data }: any) => {
      try {
        if (data?.timezone) {
          new Intl.DateTimeFormat("en", { timeZone: data.timezone }); // throws if unknown
          setTimezoneFormat(data.timezone);
        }
      } catch { /* keep the device's timezone */ }
      if (data?.language === "fr") {
        const saved = await db.from("site_content").select("data").eq("key", "lang:fr").maybeSingle();
        translate(dictionary(`${FRENCH}\n${saved.data?.data?.lines ?? ""}`));
      }
    });
  }, [user?.id]);
  return null;
}
