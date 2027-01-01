import { useStaffing } from "@/lib/staffing";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth, homeFor } from "@/lib/auth";

const nav = [
  { to: "/jobs", label: "Find jobs" },
  { label: "Platform", to: "/platform" as const },
  { label: "AI", to: "/ai" as const },
  { label: "Companies", to: "/companies" as const },
  { label: "Talent", to: "/talent" as const },
  { label: "Pricing", to: "/pricing" as const },
  { label: "About", to: "/about" as const },
];

export function SiteHeader() {
  const staffingOn = useStaffing()?.on;
  const [open, setOpen] = useState(false);
  const { user, signOut } = useAuth();
  const dashboardTo = user ? homeFor(user) : "/signin";
  const handleSignOut = async () => {
    await signOut();
    setOpen(false);
  };
  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/75 border-b border-border/60">
      <div className="container-leaf flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-display text-xl font-semibold">
          <span className="grid place-items-center h-9 w-9 rounded-xl gradient-leaf text-primary-foreground">
            <Leaf className="h-5 w-5" />
          </span>
          LEAF
        </Link>
        <nav className="hidden md:flex items-center gap-7 text-sm text-muted-foreground">
          {[...nav, ...(staffingOn ? [{ to: "/staffing" as never, label: "Staffing" }] : [])].map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeProps={{ className: "text-foreground font-medium" }}
              className="hover:text-foreground transition-colors"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Button asChild variant="ghost" size="sm"><Link to={dashboardTo}>Dashboard</Link></Button>
              <Button variant="outline" size="sm" onClick={handleSignOut}>Sign out</Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm"><Link to="/signin">Sign in</Link></Button>
              <Button asChild variant="hero" size="sm"><Link to="/signup">Get started</Link></Button>
            </>
          )}
        </div>
        <button className="md:hidden p-2" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <div className="md:hidden border-t border-border/60 bg-background">
          <div className="container-leaf py-4 flex flex-col gap-4">
            {[...nav, ...(staffingOn ? [{ to: "/staffing" as never, label: "Staffing" }] : [])].map((n) => (
              <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="text-sm text-muted-foreground">
                {n.label}
              </Link>
            ))}
            <div className="flex gap-3 pt-2">
              {user ? (
                <>
                  <Button asChild variant="hero" size="sm" className="flex-1"><Link to={dashboardTo} onClick={() => setOpen(false)}>Dashboard</Link></Button>
                  <Button variant="outline" size="sm" className="flex-1" onClick={handleSignOut}>Sign out</Button>
                </>
              ) : (
                <>
                  <Button asChild variant="outline" size="sm" className="flex-1"><Link to="/signin" onClick={() => setOpen(false)}>Sign in</Link></Button>
                  <Button asChild variant="hero" size="sm" className="flex-1"><Link to="/signup" onClick={() => setOpen(false)}>Get started</Link></Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
