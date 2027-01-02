import { landingTerms, publishedJobs, SITE } from "@/lib/seo";

export async function robots() {
  const private_ = ["/admin", "/company", "/dashboard", "/profile", "/messages", "/settings", "/applications", "/api/"];
  return new Response(`User-agent: *\n${private_.map((p) => `Disallow: ${p}`).join("\n")}\nAllow: /companies\n\nSitemap: ${SITE}/sitemap.xml\n`, { headers: { "content-type": "text/plain" } });
}

export async function sitemap() {
  const jobs = await publishedJobs();
  const urls: Array<[string, string?]> = [
    ...["/", "/jobs", "/pricing", "/about", "/companies", "/talent", "/careers", "/contact", "/faq", "/platform", "/ai"].map((p) => [p] as [string]),
    ...jobs.map((j) => [`/jobs/${(j as any).slug || j.id}`, j.created_at.slice(0, 10)] as [string, string]),
    ...landingTerms(jobs).map((t) => [`/find/${t}`] as [string]),
  ];
  const body = urls.map(([path, day]) => `<url><loc>${SITE}${path}</loc>${day ? `<lastmod>${day}</lastmod>` : ""}</url>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`,
    { headers: { "content-type": "application/xml", "cache-control": "public, max-age=3600" } });
}
