import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminJobs } from "@/components/admin-jobs";
import { DashboardLayout } from "@/components/dashboard-layout";
import { nested } from "@/components/nested";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/company/jobs")({
  head: () => ({
    meta: [
      { title: "Manage jobs — LEAF Employer" },
      { name: "description", content: "Create, publish, pause and close your open roles on LEAF." },
      { property: "og:title", content: "Manage jobs — LEAF Employer" },
      { property: "og:description", content: "Create, publish, pause and close your open roles on LEAF." },
    ],
  }),
  component: nested(CompanyJobs),
});

function CompanyJobs() {
  return (
    <DashboardLayout role="company" title="Jobs" actions={<Button asChild variant="hero"><Link to="/company/jobs/new">Post a job</Link></Button>}>
      <AdminJobs mine onChange={() => {}} />
    </DashboardLayout>
  );
}
