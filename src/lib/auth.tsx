import { uploadSignupCac } from "@/lib/cac-signup.functions";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Navigate, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export type Role = "talent" | "company";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  company?: string;
  headline?: string;
  phone?: string;
  location?: string;
  openTo?: string;
  bio?: string;
  avatarUrl?: string;
  isSuperAdmin?: boolean;
};

type AuthContextValue = {
  user: AuthUser | null;
  ready: boolean;
  signIn: (input: { email: string; password: string; role?: Role }) => Promise<AuthUser>;
  signUp: (input: {
    cacFile?: File;
    name: string;
    email: string;
    password: string;
    role: Role;
    company?: string;
  }) => Promise<AuthUser>;
  signInWithGoogle: () => Promise<void>;
  refresh: () => Promise<AuthUser | null>;
  updateUser: (patch: Partial<AuthUser>) => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function loadProfile(userId: string, email: string): Promise<AuthUser | null> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  const { data: roles } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  const roleSet = new Set((roles ?? []).map((r) => r.role));
  const uiRole: Role = roleSet.has("employer") || profile?.account_type === "company" ? "company" : "talent";
  return {
    id: userId,
    email,
    name: profile?.full_name || email.split("@")[0] || "LEAF user",
    role: uiRole,
    company: profile?.company_name ?? undefined,
    headline: profile?.headline ?? undefined,
    phone: profile?.phone ?? undefined,
    location: profile?.location ?? undefined,
    openTo: profile?.open_to ?? undefined,
    bio: profile?.bio ?? undefined,
    avatarUrl: profile?.avatar_url ?? undefined,
    isSuperAdmin: roleSet.has("super_admin"),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const hydrate = async (session: { user: { id: string; email?: string } } | null) => {
      if (!session?.user?.email) {
        if (!cancelled) setUser(null);
        return;
      }
      const u = await loadProfile(session.user.id, session.user.email);
      if (!cancelled) setUser(u);
    };

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer to avoid deadlock inside the listener
      setTimeout(() => void hydrate(session), 0);
    });

    supabase.auth.getSession().then(({ data }) => {
      void hydrate(data.session).finally(() => {
        if (!cancelled) setReady(true);
      });
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn: AuthContextValue["signIn"] = async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    if (!data.user?.email) throw new Error("No user returned.");
    const next = await loadProfile(data.user.id, data.user.email);
    if (!next) throw new Error("Profile not found.");
    setUser(next);
    return next;
  };

  const signUp: AuthContextValue["signUp"] = async ({ name, email, password, role, company, cacFile }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: {
          full_name: name,
          account_type: role === "company" ? "company" : "talent",
          company_name: company ?? null,
        },
      },
    });
    if (error) throw new Error(error.message);
    if (!data.user?.email) throw new Error("Sign up failed.");
    // No session means the email must be confirmed first
    if (!data.session) {
      // Send the CAC file now: the person has no session until they confirm
      let cacFailed = false;
      if (role === "company" && cacFile) {
        try {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error("Could not read the file."));
            reader.readAsDataURL(cacFile);
          });
          await uploadSignupCac({ data: { userId: data.user.id, filename: cacFile.name, base64: dataUrl.slice(dataUrl.indexOf(",") + 1) } });
        } catch {
          cacFailed = true;
        }
      }
      window.location.assign(cacFailed ? "/check-email?cac=failed" : "/check-email");
      return new Promise<never>(() => {});
    }
    const next = await loadProfile(data.user.id, data.user.email);
    if (next) setUser(next);
    return next ?? {
      id: data.user.id,
      email,
      name,
      role,
      company,
    };
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) throw new Error(error.message);
  };

  const refresh = async (): Promise<AuthUser | null> => {
    const { data } = await supabase.auth.getUser();
    if (!data.user?.email) return null;
    const u = await loadProfile(data.user.id, data.user.email);
    setUser(u);
    return u;
  };

  const updateUser: AuthContextValue["updateUser"] = (patch) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, ready, signIn, signUp, signInWithGoogle, refresh, updateUser, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}

export function roleHome(role: Role): "/dashboard" | "/company" {
  return role === "talent" ? "/dashboard" : "/company";
}

/** Where a signed-in user should land: super admins go to the admin console. */
export function homeFor(user: AuthUser | null): "/dashboard" | "/company" | "/admin" {
  if (!user) return "/dashboard";
  if (user.isSuperAdmin) return "/admin";
  return roleHome(user.role);
}


export function RequireAuth({ role, children }: { role?: Role; children: ReactNode }) {
  const { user, ready } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (!ready) {
    return (
      <div className="min-h-screen grid place-items-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }
  if (!user) return <Navigate to="/signin" search={{ redirect: pathname }} replace />;
  // Super admins can view any workspace.
  if (role && user.role !== role && !user.isSuperAdmin) {
    return <Navigate to={roleHome(user.role)} replace />;
  }

  return <>{children}</>;
}
