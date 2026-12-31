import { createFileRoute } from "@tanstack/react-router";
import { CmsPage } from "@/components/cms-page";

export const Route = createFileRoute("/p/$slug")({ component: Page });

function Page() {
  const { slug } = Route.useParams();
  return <CmsPage slug={slug} fallback={<p className="p-10 text-center">Page not found.</p>} />;
}
