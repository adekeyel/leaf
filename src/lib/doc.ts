// Turns AI text (which uses markdown symbols) into clean headings, paragraphs and bullets.
export type Part = { kind: "title" | "heading" | "sub" | "text" | "bullet"; text: string };

export const DOC_STYLE =
  "Write a polished, ready-to-send document with clear sentences and short paragraphs. Use '# ' for the title or name, '## ' for section headings, '### ' for job or school entries and '- ' for bullets. No bold, tables, code blocks or notes to the reader. Never invent facts. ";

export function parseDoc(raw: string): Part[] {
  const clean = (s: string) => s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)").replace(/\*\*|__|`/g, "").replace(/(^|\s)\*(\S[^*]*)\*/g, "$1$2").trim();
  const parts: Part[] = [];
  let open = false;
  for (const line of raw.replace(/\r/g, "").split("\n")) {
    const t = line.trim();
    if (!t || /^(```|[-*_]{3,}$|\|[\s:|-]+\|$)/.test(t)) { open = false; continue; }
    const h = /^(#{1,6})\s+(.*)$/.exec(t);
    const b = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(t);
    const boldOnly = /^\*\*[^*]+\*\*:?$/.test(t);
    if (h) parts.push({ kind: h[1].length === 1 ? "title" : h[1].length === 2 ? "heading" : "sub", text: clean(h[2]) });
    else if (boldOnly) parts.push({ kind: "sub", text: clean(t).replace(/:$/, "") });
    else if (b) parts.push({ kind: "bullet", text: clean(b[1]) });
    else if (t.startsWith("|")) parts.push({ kind: "text", text: clean(t.split("|").filter(Boolean).join(" · ")) });
    else if (open) parts[parts.length - 1].text += ` ${clean(t)}`;
    else parts.push({ kind: "text", text: clean(t) });
    // Only ordinary sentences continue onto the next line; short lines (address, dates) stay separate
    open = !h && !boldOnly && !b && !t.startsWith("|") && t.length > 60;
  }
  return parts;
}

export const plainText = (parts: Part[]) =>
  parts.map((p) => (p.kind === "bullet" ? `• ${p.text}` : p.kind === "heading" || p.kind === "title" ? `\n${p.text.toUpperCase()}` : p.text)).join("\n").trim();

export async function makePdf(parts: Part[]): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const margin = 20;
  let y = margin;
  // The built-in PDF font has no naira sign or emoji
  const safe = (s: string) => s.replace(/₦/g, "NGN ").replace(/[→]/g, "-").replace(/[^\x20-\x7E\u00A0-\u00FF–—‘’“”•…]/g, "");
  const style = { title: [18, "bold", 2, 3], heading: [13, "bold", 5, 2], sub: [11, "bold", 3, 1], text: [10.5, "normal", 1, 1.5], bullet: [10.5, "normal", 0, 0.8] } as const;
  for (const p of parts) {
    const [size, weight, before, after] = style[p.kind];
    pdf.setFont("helvetica", weight).setFontSize(size);
    const indent = p.kind === "bullet" ? 5 : 0;
    const lines: string[] = pdf.splitTextToSize(safe(p.text), 210 - margin * 2 - indent);
    const step = size * 0.5;
    y += before;
    if (y + step * (p.kind === "heading" || p.kind === "sub" ? 3 : 1) > 297 - margin) { pdf.addPage(); y = margin; }
    lines.forEach((line, i) => {
      if (y > 297 - margin) { pdf.addPage(); y = margin; }
      if (p.kind === "bullet" && i === 0) pdf.text("•", margin + 1, y);
      pdf.text(line, margin + indent, y);
      y += step;
    });
    if (p.kind === "heading") { pdf.setDrawColor(180).line(margin, y - 3, 210 - margin, y - 3); y += 1; }
    y += after;
  }
  return pdf.output("blob");
}
