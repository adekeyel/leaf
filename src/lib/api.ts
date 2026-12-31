// Lightweight, typed API client for the LEAF backend.
// Configured via VITE_API_URL. Reads/writes the bearer token from localStorage
// so it survives reloads and is shared with the auth provider.

const BASE_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

const TOKEN_KEY = "leaf.auth.token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

type Options = Omit<RequestInit, "body"> & {
  body?: unknown;
  auth?: boolean;
};

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  if (!BASE_URL) {
    throw new ApiError("VITE_API_URL is not configured.", 0, null);
  }
  const { body, auth = true, headers, ...rest } = opts;
  const h = new Headers(headers as HeadersInit | undefined);
  if (body !== undefined && !(body instanceof FormData)) {
    h.set("Content-Type", "application/json");
  }
  if (auth) {
    const t = getToken();
    if (t) h.set("Authorization", `Bearer ${t}`);
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path.startsWith("/") ? path : `/${path}`}`, {
      ...rest,
      headers: h,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });
  } catch (e) {
    throw new ApiError(
      "Could not reach LEAF backend (network or CORS error).",
      0,
      e instanceof Error ? e.message : null,
    );
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const msg =
      (data && typeof data === "object" && "message" in (data as Record<string, unknown>)
        ? String((data as { message: unknown }).message)
        : null) || res.statusText || `Request failed (${res.status})`;
    throw new ApiError(Array.isArray(msg) ? msg.join(", ") : msg, res.status, data);
  }

  return data as T;
}

// ---- Backend role mapping --------------------------------------------------

export type ApiRole = "JOB_SEEKER" | "EMPLOYER" | "ADMIN";
export type UiRole = "talent" | "company";

export function toApiRole(role: UiRole): ApiRole {
  return role === "talent" ? "JOB_SEEKER" : "EMPLOYER";
}

export function toUiRole(role: ApiRole | string | undefined): UiRole {
  return role === "EMPLOYER" || role === "ADMIN" ? "company" : "talent";
}

// ---- Auth endpoints --------------------------------------------------------

export type ApiUser = {
  id?: string;
  email: string;
  fullName?: string;
  role?: ApiRole | string;
  companyName?: string;
  headline?: string;
  phone?: string;
  location?: string;
  openTo?: string;
  bio?: string;
  avatarUrl?: string;
};

export type UpdateUserInput = {
  fullName?: string;
  headline?: string;
  phone?: string;
  location?: string;
  openTo?: string;
  bio?: string;
};

export type AuthResponse = {
  access_token?: string;
  accessToken?: string;
  token?: string;
  user?: ApiUser;
};

export function pickToken(r: AuthResponse): string | null {
  return r.access_token ?? r.accessToken ?? r.token ?? null;
}

export const authApi = {
  register: (input: { fullName: string; email: string; password: string; role: ApiRole }) =>
    api<AuthResponse>("/auth/register", { method: "POST", body: input, auth: false }),
  login: (input: { email: string; password: string }) =>
    api<AuthResponse>("/auth/login", { method: "POST", body: input, auth: false }),
  // /users/me returns the fuller record; /auth/profile is the leaner fallback.
  me: async (): Promise<ApiUser> => {
    try {
      return await api<ApiUser>("/users/me", { method: "GET" });
    } catch {
      const p = await api<{ userId?: string; email: string; role?: string; fullName?: string }>(
        "/auth/profile",
        { method: "GET" },
      );
      return { id: p.userId, email: p.email, role: p.role, fullName: p.fullName };
    }
  },
};

export const usersApi = {
  me: () => api<ApiUser>("/users/me", { method: "GET" }),
  update: (input: UpdateUserInput) =>
    api<ApiUser>("/users/me", { method: "PATCH", body: input }),
  uploadAvatar: (file: File) => {
    const fd = new FormData();
    fd.append("avatar", file);
    return api<ApiUser | { avatarUrl: string }>("/users/avatar", {
      method: "POST",
      body: fd,
    });
  },
  changePassword: (input: { oldPassword: string; newPassword: string }) =>
    api<{ message?: string }>("/users/change-password", { method: "POST", body: input }),
};

// ---- Domain endpoints (best-effort; backend wires them) --------------------

export type ApiJob = {
  id: string;
  title: string;
  company?: string;
  companyName?: string;
  location?: string;
  type?: string;
  salary?: string;
  tags?: string[];
  description?: string;
};

export const jobsApi = {
  list: () => api<ApiJob[] | { data: ApiJob[] }>("/jobs", { auth: false }),
  get: (id: string) => api<ApiJob>(`/jobs/${id}`, { auth: false }),
};
