import { Outlet, useChildMatches } from "@tanstack/react-router";

/** Lets a page that has sub-pages (e.g. /jobs/123) show the sub-page instead of itself. */
export function nested(Page: React.ComponentType) {
  return function Nested() {
    return useChildMatches().length > 0 ? <Outlet /> : <Page />;
  };
}
