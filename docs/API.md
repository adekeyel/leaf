# LEAF API specifications

**Last checked against:** route, library, middleware, and migration sources on 2026-12-27.

## 1. API boundary

The checked-in app does **not** expose a stable custom REST API or Swagger specification. Domain screens use `@supabase/supabase-js` against Supabase tables and Storage, with PostgreSQL row-level security as the data authorization boundary. AI operations use TanStack Start server functions. There are no route files under `src/routes/api/` in the checked-in project.

Use the contracts below for this app. Do not assume a Railway/NestJS endpoint, URL, or REST contract is active in the current implementation.

## 2. Authentication

The browser auth provider in `src/lib/auth.tsx` uses Cloud Auth:

| Operation | SDK call | Result/use |
| --- | --- | --- |
| Sign up | `supabase.auth.signUp` | Creates an account with `full_name`, `account_type`, and optional `company_name` metadata; a database trigger creates the profile and base role. |
| Password sign-in | `supabase.auth.signInWithPassword` | Loads the profile and role rows to build the app user. |
| Google sign-in | `supabase.auth.signInWithOAuth({ provider: "google" })` | Starts the configured Google OAuth flow. |
| Session restore | `getSession` plus `onAuthStateChange` | Hydrates the current application user. |
| Sign out | `supabase.auth.signOut` | Ends the Cloud Auth session and clears app user state. |

The UI role is talent or company, derived from the role/profile. `super_admin` has a separate flag and is sent to `/admin`; client route guards redirect unauthenticated users to `/signin` and mismatched workspace roles to their home. These client guards improve navigation but do not replace database row-level security.

Server-function authentication is provided by `requireSupabaseAuth` in `src/integrations/supabase/auth-middleware.ts`. It requires an `Authorization: Bearer <access-token>` header, verifies claims, and supplies a request-scoped Cloud client and user ID to the handler.

## 3. Direct Cloud data operations

These are SDK table/storage operations rather than HTTP paths. The actual row visibility and allowed writes are controlled by the policies documented in [ERD.md](./ERD.md).

| Domain | Main data objects | Current operations |
| --- | --- | --- |
| Profile and files | `profiles`, `avatars`, `cvs`, `cac-documents` | Read/update own profile; upload CV, avatar, and CAC documents; create short-lived signed URLs for private CV/CAC objects. |
| Recruitment | `jobs`, `applications`, `interviews` | Public published-job read; employer job writes; talent applications; application-stage changes; schedule/view interviews. |
| Messaging | `conversations`, `messages` | Find/create a participant conversation, list messages, send messages, update last-message time, mark messages read. |
| Notifications | `notifications` | List recent notifications, count unread, mark one/all read, add user notifications, admin broadcast. |
| Offers | `offers` | Employer create/list/withdraw; candidate list/respond accepted or declined. |
| Workforce/payroll | `departments`, `employees`, `leave_requests`, `employee_events`, `payroll_runs`, `payslips` | Company-scoped CRUD/review operations as authorized by RLS; employee self-reads where policies permit. |
| Recruiter teams | `recruiter_seats` | Company creates/updates seat rows and permission flags; not a full Auth invitation API or universally enforced granular authorization system. |
| Administration | `profiles`, `user_roles`, `jobs`, `applications`, `audit_logs` | Administrative review, moderation actions, plan/role changes, audit reads, and broadcast inserts, subject to database policies. |

## 4. AI server-function contracts

All functions below are declared in `src/lib/ai.functions.ts` as TanStack Start `POST` server functions and use `requireSupabaseAuth`. They enforce Pro/Enterprise access on the server, with `admin` and `super_admin` bypass. Inputs are manually validated and may be truncated as specified. Outputs are plain JSON objects. Errors are thrown by the handler and surfaced through the TanStack Start server-function mechanism; these are not stable public REST endpoints.

| Function | Input | Output |
| --- | --- | --- |
| `aiWriteJobDescription` | `{ brief: string, title?: string }` | `{ description: string }` |
| `aiParseCv` | `{ text: string }`; text truncated to 20,000 characters | `{ headline: string, bio: string, skills: string[], years_experience: number, recent_employer: string, location: string }` |
| `aiJobMatch` | `{ jobId: string }` | `{ score: number, summary: string, reasons: string[] }` |
| `aiShortlist` | `{ jobId: string }`; handler requires the job to belong to the caller | `{ rankings: Array<{ applicationId: string, score: number, summary: string }> }` |
| `aiBuildCv` | `{ targetRole?: string, extra?: string }`; `extra` truncated to 8,000 characters | `{ cv: string }` |
| `aiCoverLetter` | `{ jobTitle?: string, company?: string, jobDescription?: string, tone?: string }`; job title or description is required; description truncated to 8,000 characters | `{ letter: string }` |
| `aiInterviewCoach` | `{ role?: string, question?: string, answer?: string }`; answer truncated to 6,000 characters; answer presence selects grading mode | Ask mode: `{ question, hint, feedback: null }`. Grade mode: `{ question, hint: "", feedback: { score, strengths, improvements, model_answer } }`. |
| `aiCareerCoach` | `{ question: string }`; question truncated to 4,000 characters | `{ answer: string }` |
| `aiOptimizeResume` | `{ cv: string, targetRole?: string, jobDescription?: string }`; CV truncated to 20,000 and description to 8,000 characters | `{ ats_score: number, issues: string[], keywords_missing: string[], optimized_cv: string }` |
| `aiSkillsGap` | `{ targetRole: string }`; role truncated to 200 characters | `{ readiness: number, have: string[], missing: string[], learning_plan: Array<{ skill: string, how: string, weeks: number }> }` |
| `aiSalaryRecommendation` | `{ role: string, location?: string, years?: number, currency?: string }`; role truncated to 200 characters | `{ currency: string, low: number, mid: number, high: number, period: string, notes: string[], negotiation_tips: string[] }` |
| `aiRecruitmentInsights` | No input object | `{ headline: string, insights: string[], bottlenecks: string[], risk_flags: string[], actions: string[] }` |

The function names and return shapes are internal app contracts. Any future public API should define stable versioning, explicit request/response schemas, rate limits, caller authentication, and authorization independently.

## 5. Legacy REST wrapper (inactive in current UI)

`src/lib/api.ts` contains an optional JSON/fetch wrapper configured by `VITE_API_URL` and declares these paths:

| Method | Path | Purpose declared in wrapper |
| --- | --- | --- |
| `POST` | `/auth/register` | Registration |
| `POST` | `/auth/login` | Login |
| `GET` | `/users/me` | User profile, with `/auth/profile` fallback |
| `PATCH` | `/users/me` | Update supported user fields |
| `POST` | `/users/avatar` | Avatar upload |
| `POST` | `/users/change-password` | Password change |
| `GET` | `/jobs` | Public job listing |
| `GET` | `/jobs/{id}` | Public job details |

Repository search found no application imports/call sites for this wrapper beyond its own declarations. Treat these paths as legacy/inactive, not the current app's guaranteed backend contract. If it is reactivated, confirm the provider, URL, authentication behavior, CORS, and response schemas before depending on it.

## 6. Contract maintenance checklist

When changing an API:

1. Keep input validation, authentication, ownership checks, and output DTOs in the implementation.
2. Update the function/data-operation table here in the same change.
3. If an operation is public or externally callable, document its stable URL, authentication/signature verification, validation, response codes, and privacy boundary.
4. Keep server authorization and database RLS aligned; a UI-only guard is never sufficient for private data or privileged actions.
5. Recheck AI tier gating and the exact input truncation/output type after changes to `src/lib/ai.functions.ts`.