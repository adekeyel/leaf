import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site-layout";

export const Route = createFileRoute("/check-email")({ component: CheckEmail });

function CheckEmail() {
  return (
    <SiteLayout>
      <div className="container-leaf max-w-lg py-20 space-y-4">
        <h1 className="text-3xl">Check your inbox</h1>
        <p>We sent you a confirmation link. Open it to activate your account, then sign in. Look in your spam folder too.</p>
        <p className="text-muted-foreground">
          {typeof window !== "undefined" && window.location.search.includes("cac=failed")
            ? "Your CAC document could not be saved. Upload it from your dashboard after signing in."
            : "Employers: a CAC document you attached is now waiting for review. After signing in, choose your plan."}
        </p>
        <Link to="/signin" className="text-primary">Go to sign in</Link>
      </div>
    </SiteLayout>
  );
}
