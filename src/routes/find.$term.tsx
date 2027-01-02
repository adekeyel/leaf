import { createFileRoute, Link } from "@tanstack/react-router";
import { JobList } from "@/components/job-list";
import { SiteLayout } from "@/components/site-layout";
import { findJobs, publishedJobs, SITE, slug, words } from "@/lib/seo";

const title = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

export const Route = createFileRoute("/find/$term")({
  loader: async ({ params }) => findJobs(await publishedJobs(), params.term),
  head: ({ loaderData, params }) => {
    const name = title(words(params.term) || "Latest");
    const useful = !!loaderData && loaderData.exact.length + loaderData.related.length > 0;
    // The wording only promises what the page really shows
    const heading = loaderData?.exact.length ? `${name} jobs worldwide` : loaderData?.related.length ? `${name} and ${loaderData.field!.toLowerCase()} jobs worldwide` : `${name} jobs`;
    const description = loaderData?.exact.length
      ? `${loaderData.exact.length} open ${name} role(s) on LEAF. Apply online.`
      : `See open ${loaderData?.field?.toLowerCase() ?? ""} roles on LEAF and get alerts for ${name} jobs.`;
    return {
      meta: [
        { title: `${heading} | LEAF` }, { name: "description", content: description },
        { property: "og:title", content: heading }, { property: "og:description", content: description },
        ...(useful ? [] : [{ name: "robots", content: "noindex,follow" }]),
      ],
      links: [{ rel: "canonical", href: `${SITE}/find/${slug(words(params.term))}` }],
    };
  },
  component: Find,
});

function Find() {
  const { term, field, exact, related, latest } = Route.useLoaderData();
  const name = title(term || "Latest");
  return (
    <SiteLayout>
      <div className="container-leaf py-10">
        <h1 className="text-3xl">{name} jobs</h1>
        {exact.length === 0 && <p className="mt-2 text-muted-foreground">There are no {name} openings right now.{related.length > 0 ? ` These ${field!.toLowerCase()} roles are available.` : ""}</p>}
        <JobList heading={`${name} openings`} jobs={exact} />
        <JobList heading={`Related ${field?.toLowerCase() ?? ""} roles`} jobs={related} />
        <JobList heading="Latest jobs on LEAF" jobs={latest} />
        <p className="mt-8 text-sm"><Link to="/signup" className="text-primary">Create a profile to get job alerts</Link> or <Link to="/jobs" className="text-primary">browse all jobs</Link>.</p>
      </div>
    </SiteLayout>
  );
}
