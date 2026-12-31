/** Editable pieces of text inside a page: visible text and input placeholders. */
export function collectText(root: Element) {
  const items: Array<{ key: string; set: (v: string) => void }> = [];
  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, 4 /* text nodes */);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const node = n as Text & { original?: string; shown?: string };
    // If React has rewritten the node since our last change, start from its new text
    if (node.original === undefined || node.nodeValue !== node.shown) node.original = node.nodeValue ?? "";
    const key = node.original.trim();
    if (!/\p{L}|\p{N}/u.test(key) || node.parentElement?.closest("script,style")) continue;
    items.push({
      key,
      set: (v) => {
        const next = node.original!.replace(key, () => v);
        node.shown = next;
        if (node.nodeValue !== next) node.nodeValue = next;
      },
    });
  }
  root.querySelectorAll<HTMLInputElement>("input[placeholder],textarea[placeholder]").forEach((el) => {
    el.dataset.original ??= el.placeholder;
    items.push({ key: el.dataset.original, set: (v) => { el.placeholder = v; } });
  });
  return items;
}
