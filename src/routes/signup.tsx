import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState, type FormEvent } from "react";
import { Leaf, ArrowRight, Building2, GraduationCap, Check, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth, roleHome } from "@/lib/auth";
import { uploadCac } from "@/lib/profile";
import { toast } from "sonner";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Get started — LEAF" }, { name: "description", content: "Create your LEAF account. Free for job seekers, 14-day trial for companies." }] }),
  component: SignUp,
});

function SignUp() {
  const [role, setRole] = useState<"talent" | "company">("talent");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cacFile, setCacFile] = useState<File | null>(null);
  const cacRef = useRef<HTMLInputElement>(null);
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password || submitting) return;
    if (role === "company" && (!company || !cacFile)) {
      setError("Company name and CAC document are required to register as an employer.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await signUp({ name, email, password, role, company: role === "company" ? company : undefined, cacFile: role === "company" ? cacFile ?? undefined : undefined });
      if (role === "company" && cacFile) {
        try {
          await uploadCac(cacFile);
          toast.success("CAC uploaded — awaiting admin approval.");
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "CAC upload failed. Please retry from your dashboard.");
        }
      }
      void navigate({ to: role === "talent" ? "/onboarding" : roleHome("company") });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign up failed.");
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
          <h2 className="font-display text-4xl leading-tight">Start with LEAF.</h2>
          <p className="mt-4 text-primary-foreground/85 max-w-md">Free unlimited job applications for talent. Employers upload their CAC once — LEAF handles the rest.</p>
          <ul className="mt-8 space-y-2 text-sm">
            {["AI-powered matching", "Multi-currency payroll", "12 AI modules included", "Enterprise security"].map((f) => (
              <li key={f} className="flex items-center gap-2"><Check className="h-4 w-4" />{f}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link to="/" className="lg:hidden flex items-center gap-2 font-display text-xl font-semibold mb-8">
            <span className="grid place-items-center h-9 w-9 rounded-xl gradient-leaf text-primary-foreground"><Leaf className="h-5 w-5" /></span>
            LEAF
          </Link>
          <h1 className="font-display text-3xl">Create your account</h1>
          <p className="mt-2 text-sm text-muted-foreground">Pick what describes you best.</p>

          <div className="mt-6 grid grid-cols-2 gap-3">
            {([
              ["talent", GraduationCap, "I'm looking for work"],
              ["company", Building2, "I'm hiring"],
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
            {role === "company" && (
              <div>
                <label className="text-sm font-medium">Company name</label>
                <input required value={company} onChange={(e) => setCompany(e.target.value)} className="mt-2 w-full rounded-xl border border-input bg-background px-4 h-11 text-sm outline-none focus:ring-2 focus:ring-ring" />
              </div>
            )}
            <div>
              <label className="text-sm font-medium">Full name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-2 w-full rounded-xl border border-input bg-background px-4 h-11 text-sm outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="text-sm font-medium">Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-input bg-background px-4 h-11 text-sm outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="text-sm font-medium">Password</label>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-input bg-background px-4 h-11 text-sm outline-none focus:ring-2 focus:ring-ring" />
            </div>
            {role === "company" && (
              <div>
                <label className="text-sm font-medium">CAC document (required)</label>
                <p className="text-xs text-muted-foreground mt-1">Corporate Affairs Commission certificate. PDF/JPG/PNG. Approved by LEAF admin before you can post jobs.</p>
                <input ref={cacRef} type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => setCacFile(e.target.files?.[0] ?? null)} />
                <button type="button" onClick={() => cacRef.current?.click()} className="mt-2 w-full rounded-xl border border-dashed border-input bg-background px-4 py-3 text-sm flex items-center justify-center gap-2 hover:border-primary">
                  <Upload className="h-4 w-4" />
                  {cacFile ? cacFile.name : "Choose CAC file"}
                </button>
              </div>
            )}
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" variant="hero" size="lg" className="w-full" disabled={submitting}>
              {submitting ? "Creating account…" : <>Create account <ArrowRight className="h-4 w-4" /></>}
            </Button>
          </form>
          <p className="mt-8 text-sm text-muted-foreground">
            Already have an account? <Link to="/signin" className="text-primary font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
