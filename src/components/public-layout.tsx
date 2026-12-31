import { DashboardLayout } from "@/components/dashboard-layout";
import { SiteLayout } from "@/components/site-layout";
import { useAuth } from "@/lib/auth";

/** Job pages: visitors get the public site, signed-in people get their dashboard. */
export function PublicOrDashboard(props: React.ComponentProps<typeof DashboardLayout>) {
  const { user } = useAuth();
  if (user) return <DashboardLayout {...props} />;
  return (
    <SiteLayout>
      <div className="container-leaf py-10">
        <h1 className="text-3xl">{props.title}</h1>
        {props.description && <p className="mt-1 mb-6 text-muted-foreground">{props.description}</p>}
        {props.children}
      </div>
    </SiteLayout>
  );
}
