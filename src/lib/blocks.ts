import { db } from "@/lib/plans";

export type Block = { id: string; title: string; text: string; image: string; cards: string; buttons: string; collapsible: boolean; form: boolean; widget?: string };
export type BuiltPage = { title: string; blocks: Block[] } | null;

export const emptyBlock = (): Block => ({ id: crypto.randomUUID(), title: "", text: "", image: "", cards: "", buttons: "", collapsible: false, form: false, widget: "" });
export const rows = (s: string) => s.split("\n").filter((l) => l.trim()).map((l) => l.split("|").map((x) => x.trim()));
export const safeUrl = (u = "") => (/^(\/(?!\/)|https:\/\/|mailto:|tel:|#)/.test(u) ? u : undefined);

/** Loaded on the server, so visitors never see the old wording first. */
export async function loadPage(slug: string): Promise<BuiltPage> {
  try {
    const { data } = await db.from("site_pages").select("title,blocks").eq("slug", slug).eq("published", true).maybeSingle();
    return data?.blocks?.length ? data : null;
  } catch {
    return null;
  }
}
