/** Everything editable on a page without changing its design: words, placeholders, links, images and sections. */
export type Item = { key: string; original: string; set: (v: string) => void };

export function collectText(root: Element): Item[] {
  const items: Item[] = [];
  const walker = root.ownerDocument.createTreeWalker(root, 4 /* text nodes */);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const node = n as Text & { original?: string; shown?: string };
    // If React has rewritten the node since our last change, start from its new text
    if (node.original === undefined || node.nodeValue !== node.shown) node.original = node.nodeValue ?? "";
    const key = node.original.trim();
    if (!/\p{L}|\p{N}/u.test(key) || node.parentElement?.closest("script,style")) continue;
    items.push({ key, original: key, set: (v) => {
      const next = node.original!.replace(key, () => v);
      node.shown = next;
      if (node.nodeValue !== next) node.nodeValue = next;
    } });
  }
  const safe = (u: string) => /^(\/(?!\/)|https:\/\/|mailto:|tel:|#)/.test(u);
  const attribute = (selector: string, name: string, prefix: string, check: boolean) =>
    root.querySelectorAll<HTMLElement>(selector).forEach((el) => {
      const store = `original${name}`;
      el.dataset[store] ??= el.getAttribute(name) ?? "";
      const original = el.dataset[store]!;
      items.push({ key: `${prefix}${original}`, original, set: (v) => {
        if ((!check || safe(v)) && el.getAttribute(name) !== v) el.setAttribute(name, v);
      } });
    });
  attribute("input[placeholder],textarea[placeholder]", "placeholder", "placeholder:", false);
  attribute("a[href]", "href", "link:", true);
  attribute("img[src]", "src", "image:", true);
  root.querySelectorAll<HTMLElement>("section").forEach((el) => {
    const heading = el.querySelector("h1,h2")?.textContent?.trim();
    if (heading) items.push({ key: `section:${heading}`, original: "shown", set: (v) => { el.style.display = v === "hidden" ? "none" : ""; } });
  });
  return items;
}
