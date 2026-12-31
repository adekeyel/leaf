import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Choose a new password — LEAF" }] }),
  component: ResetPassword,
});

function ResetPassword() {
  const [ready, setReady] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setReady(Boolean(data.session)));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) toast.error(error.message);
    else setDone(true);
  };

  return (
    <div className="min-h-screen grid place-items-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 space-y-4">
        <h1 className="text-2xl">Choose a new password</h1>
        {done ? <p className="text-sm">Your password has been changed.</p>
          : ready === false ? <p className="text-sm">This link is invalid or has expired. <Link to="/forgot-password" className="text-primary">Request a new one</Link>.</p>
          : (
            <form onSubmit={save} className="space-y-4">
              <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" aria-label="New password" />
              <Button variant="hero" className="w-full" disabled={!ready}>Save password</Button>
            </form>
          )}
        <Link to="/" className="block text-sm text-primary">Go to home page</Link>
      </div>
    </div>
  );
}
