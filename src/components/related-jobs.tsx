import { useEffect, useState } from "react";
import { JobList } from "@/components/job-list";
import { findJobs, publishedJobs, type Found } from "@/lib/seo";

/** Shown when a search finds nothing exact. */
export function RelatedJobs({ query }: { query: string }) {
  const [found, setFound] = useState<Found | null>(null);
  useEffect(() => {
    if (!query.trim()) return setFound(null);
    const timer = setTimeout(() => void publishedJobs().then((jobs) => setFound(findJobs(jobs, query))), 400);
    return () => clearTimeout(timer);
  }, [query]);
  if (!found || found.exact.length > 0) return null;
  return <JobList heading={found.related.length ? `Related ${found.field!.toLowerCase()} roles you may like` : "Latest jobs you may like"} jobs={found.related.length ? found.related : found.latest} />;
}
