import { useLocked } from "@/lib/features";
import { usePayrollOn } from "@/components/payroll-feature";
import { type ReactNode, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Leaf, LayoutDashboard, Briefcase, FileText, User, MessageSquare,
  Calendar, Settings, Building2, Users, GitBranch, Wallet, Globe2,
  Menu, X, Bell, Search, LogOut, PlusCircle, Sparkles,
  FileSignature, CalendarDays, History, BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RequireAuth, useAuth, type Role } from "@/lib/auth";

type NavItem = { label: string; to: string; icon: React.ComponentType<{ className?: string }> };

const talentNav: NavItem[] = [
  { label: "Overview", to: "/dashboard", icon: LayoutDashboard },
  { label: "Browse Jobs", to: "/jobs", icon: Briefcase },
  { label: "My Applications", to: "/applications", icon: FileText },
  { label: "Interviews", to: "/interviews", icon: Calendar },
  { label: "My Offers", to: "/offers", icon: FileSignature },
  { label: "AI Studio", to: "/ai-studio", icon: Sparkles },
  { label: "Messages", to: "/messages", icon: MessageSquare },
  { label: "Notifications", to: "/notifications", icon: Bell },
  { label: "My Profile", to: "/profile", icon: User },
  { label: "My CVs", to: "/cvs", icon: FileText },
  { label: "My Work", to: "/my-work", icon: FileText },
  { label: "Recruiting", to: "/recruiting", icon: FileText },
  { label: "Settings", to: "/settings", icon: Settings },
];

const companyNav: NavItem[] = [
  { label: "Overview", to: "/company", icon: LayoutDashboard },
  { label: "Jobs", to: "/company/jobs", icon: Briefcase },
  { label: "Candidates", to: "/company/candidates", icon: Users },
  { label: "Pipeline", to: "/company/pipeline", icon: GitBranch },
  { label: "Offers", to: "/company/offers", icon: FileSignature },
  { label: "Workforce", to: "/company/workforce", icon: Building2 },
  { label: "Lifecycle", to: "/company/lifecycle", icon: History },
  { label: "Leave", to: "/company/leave", icon: CalendarDays },
  { label: "Payroll", to: "/company/payroll", icon: Wallet },
  { label: "Analytics", to: "/company/analytics", icon: BarChart3 },
  { label: "Recruiter Seats", to: "/company/seats", icon: Users },
  { label: "Messages", to: "/messages", icon: MessageSquare },
  { label: "Notifications", to: "/notifications", icon: Bell },
  { label: "Settings", to: "/settings", icon: Settings },
];

interface Props {
  /**
   * When set, the page is gated to this role. Users with the wrong role are
   * redirected to their own dashboard; unauthenticated users go to /signin.
   * Omit to allow either role (e.g. shared pages like messages/settings).
   */
  role?: Role;
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function DashboardLayout(props: Props) {
  return (
    <RequireAuth role={props.role}>
      <DashboardLayoutInner {...props} />
    </RequireAuth>
  );
}

function DashboardLayoutInner({ role, title, description, actions, children }: Props) {
  const [open, setOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  // Render nav based on the actual signed-in user (falls back to page role).
  const activeRole: Role = user?.role ?? role ?? "talent";
  const nav = activeRole === "talent" ? talentNav : companyNav;
  const payrollOn = usePayrollOn();
  const locked = useLocked(user?.role ?? role ?? "talent");
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const handleSignOut = () => {
    signOut();
    void navigate({ to: "/signin" });
  };

  // Admins keep an admin view on shared pages instead of the job seeker menu
  if (user?.isSuperAdmin && ["/messages", "/notifications", "/interviews"].includes(pathname)) {
    return (
      <div className="min-h-screen bg-muted/40">
        <header className="flex items-center gap-4 bg-foreground px-4 py-3 text-background">
          <span className="font-display text-lg">LEAF Admin</span>
          <Link to="/admin" className="text-sm underline">Back to admin</Link>
        </header>
        <main className="p-4 md:p-8"><h1 className="mb-4 text-2xl">{title}</h1>{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-muted/30">
      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 z-40 h-screen w-72 shrink-0 border-r border-border bg-background transition-transform duration-200 ${
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex h-16 items-center justify-between px-6 border-b border-border">
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-semibold">
            <span className="grid place-items-center h-8 w-8 rounded-lg gradient-leaf text-primary-foreground">
              <Leaf className="h-4 w-4" />
            </span>
            LEAF
          </Link>
          <button className="lg:hidden p-2" onClick={() => setOpen(false)} aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-3 py-2">
          <div className="px-3 py-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {activeRole === "talent" ? "Talent" : "Employer"}
          </div>
          <nav className="space-y-1">
            {nav.filter((n) => payrollOn || n.to !== "/company/payroll").map((n) => {
              const active = pathname === n.to || (n.to !== "/dashboard" && n.to !== "/company" && pathname.startsWith(n.to));
              const Icon = n.icon;
              return (
                <Link
                  key={n.to}
                  to={n.to as never}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                    active
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {n.label}
                </Link>
              );
            })}
            {user?.isSuperAdmin && (
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  pathname.startsWith("/admin")
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Settings className="h-4 w-4" />
                Super admin
              </Link>
            )}
          </nav>
        </div>
        <div className="absolute bottom-0 inset-x-0 border-t border-border p-4 bg-background">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full gradient-leaf grid place-items-center text-primary-foreground font-medium">
              {initials(user?.name) || (activeRole === "talent" ? "T" : "C")}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name ?? (activeRole === "talent" ? "Talent user" : "Employer")}</p>
              <p className="text-xs text-muted-foreground truncate">
                {user?.company ?? user?.email ?? (activeRole === "talent" ? "Job seeker" : "Talent team")}
              </p>
            </div>
            <button onClick={handleSignOut} aria-label="Sign out" className="p-2 text-muted-foreground hover:text-foreground">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-30 bg-background/60 backdrop-blur-sm lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Main */}
      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-20 h-16 border-b border-border bg-background/80 backdrop-blur-xl">
          <div className="flex h-full items-center gap-3 px-4 lg:px-8">
            <button className="lg:hidden p-2" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="relative flex-1 max-w-md hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search jobs, candidates, anything…" className="pl-9 bg-muted/50 border-0" />
            </div>
            <div className="flex-1 md:hidden" />
            <Button asChild variant="ghost" size="icon" aria-label="Notifications">
              <Link to="/notifications"><Bell className="h-4 w-4" /></Link>
            </Button>
            <Button variant="ghost" size="icon" aria-label="Region">
              <Globe2 className="h-4 w-4" />
            </Button>
            {activeRole === "company" && (
              <Button asChild variant="hero" size="sm" className="hidden sm:inline-flex">
                <Link to="/company/jobs/new"><PlusCircle className="mr-1.5 h-4 w-4" />Post a job</Link>
              </Button>
            )}
          </div>
        </header>

        <div className="p-4 lg:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl md:text-3xl">{title}</h1>
              {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
            </div>
            {actions && <div className="flex gap-2">{actions}</div>}
          </div>
          {locked(pathname) ? (
            <div className="max-w-lg rounded-2xl border border-border bg-card p-6">
              <h2 className="text-xl">Choose a plan to continue</h2>
              <p className="my-3 text-sm text-muted-foreground">Your current plan does not include this page.</p>
              <Button asChild variant="hero"><Link to="/upgrade">See plans and pay</Link></Button>
            </div>
          ) : children}
        </div>
      </div>
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon }: {
  label: string; value: string; hint?: string; icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{label}</p>
        {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
      </div>
      <p className="mt-2 text-3xl font-display font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function initials(name?: string): string {
  if (!name) return "";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}
