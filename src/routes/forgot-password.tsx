import { createFileRoute, Link } from "@tanstack/react-router";
import { Leaf } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Reset password — LEAF" }] }),
  component: ForgotPassword,
});

function ForgotPassword() {
  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-leaf-mint/40 via-background to-accent/15 p-4">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8">
        <Link to="/" className="flex items-center gap-2 font-display text-lg font-semibold">
          <span className="grid place-items-center h-8 w-8 rounded-lg gradient-leaf text-primary-foreground"><Leaf className="h-4 w-4" /></span>
          LEAF
        </Link>
        <h1 className="mt-6 text-2xl">Reset your password</h1>
        <p className="mt-2 text-sm text-muted-foreground">We'll email you a secure link to set a new password.</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const email = String(new FormData(e.currentTarget).get("email"));
            const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
            if (error) toast.error(error.message);
            else toast.success("If that email has an account, a reset link is on its way.");
          }}
          className="mt-6 space-y-4"
        >
          <div>
            <Label>Email</Label>
            <Input className="mt-1.5" name="email" type="email" required placeholder="you@company.com" />
          </div>
          <Button variant="hero" className="w-full" size="lg">Send reset link</Button>
        </form>
        <p className="mt-6 text-sm text-muted-foreground text-center">
          Remembered it? <Link to="/signin" className="text-primary">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
