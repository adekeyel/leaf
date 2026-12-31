import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Leaf, ArrowRight, GraduationCap, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth, homeFor, type Role } from "@/lib/auth";

const searchSchema = z.object({
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/signin")({
  validateSearch: (s) => searchSchema.parse(s),
  head: () => ({
    meta: [
      { title: "Sign in — LEAF" },
      { name: "description", content: "Sign in to your LEAF account." },
    ],
  }),
  component: SignIn,
});

function SignIn() {
  const navigate = useNavigate();
  const { signIn, user } = useAuth();
  const { redirect: redirectTo } = Route.useSearch();
  const [role, setRole] = useState<Role>("talent");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If already signed in, bounce to the right place.
  if (user) {
    const target = redirectTo && redirectTo.startsWith("/") ? redirectTo : homeFor(user);
    return <Navigate to={target as never} replace />;
  }


  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const next = await signIn({ email, password, role });
      const target = redirectTo && redirectTo.startsWith("/") ? redirectTo : homeFor(next);
      void navigate({ to: target as never });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:block relative gradient-leaf text-primary-foreground p-12">
        <Link to="/" className="flex items-center gap-2 font-display text-xl font-semibold">
          <span className="grid place-items-center h-9 w-9 rounded-xl bg-white/15"><Leaf className="h-5 w-5" /></span>
          LEAF
        </Link>
        <div className="absolute bottom-12 left-12 right-12">
          <h2 className="font-display text-4xl leading-tight">Welcome back.</h2>
          <p className="mt-4 text-primary-foreground/85 max-w-md">Pick up where you left off — your candidates, payroll runs and analytics are waiting.</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link to="/" className="lg:hidden flex items-center gap-2 font-display text-xl font-semibold mb-8">
            <span className="grid place-items-center h-9 w-9 rounded-xl gradient-leaf text-primary-foreground"><Leaf className="h-5 w-5" /></span>
            LEAF
          </Link>
          <h1 className="font-display text-3xl">Sign in to LEAF</h1>
          <p className="mt-2 text-sm text-muted-foreground">Enter your email and password to continue.</p>

          <div className="mt-6 grid grid-cols-2 gap-3">
            {([
              ["talent", GraduationCap, "Job seeker"],
              ["company", Building2, "Employer"],
            ] as const).map(([key, Icon, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRole(key)}
                className={`text-left rounded-xl border p-4 transition-all ${role === key ? "border-primary bg-leaf-mint/40 ring-2 ring-primary/20" : "border-border bg-card hover:border-primary/40"}`}
              >
                <Icon className="h-5 w-5 text-primary" />
                <p className="mt-2 text-sm font-medium">{label}</p>
              </button>
            ))}
          </div>

          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            <div>
              <label className="text-sm font-medium">Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-input bg-background px-4 h-11 text-sm outline-none focus:ring-2 focus:ring-ring" placeholder="you@company.com" />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Password</label>
                <Link to="/forgot-password" className="text-xs text-primary">Forgot?</Link>
              </div>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-input bg-background px-4 h-11 text-sm outline-none focus:ring-2 focus:ring-ring" placeholder="••••••••" />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" variant="hero" size="lg" className="w-full" disabled={submitting}>
              {submitting ? "Signing in…" : <>Sign in <ArrowRight className="h-4 w-4" /></>}
            </Button>
          </form>
          <p className="mt-8 text-sm text-muted-foreground">
            New to LEAF? <Link to="/signup" className="text-primary font-medium">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
