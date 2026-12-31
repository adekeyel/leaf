# LEAF entity relationship model

**Last checked against:** `supabase/migrations/` and `src/integrations/supabase/types.ts` on 2026-12-27.

This model describes the schema in checked-in migrations. It is not a live Cloud schema query; confirm the target environment has applied the relevant migrations before relying on it operationally.

## 1. Relationship diagram

`auth.users` is owned by Cloud Auth and is shown as `AUTH_USER` below. All other entities are in the application schema.

```mermaid
erDiagram
  AUTH_USER ||--|| PROFILES : has
  AUTH_USER ||--o{ USER_ROLES : assigned
  AUTH_USER ||--o{ JOBS : employs
  JOBS ||--o{ APPLICATIONS : receives
  AUTH_USER ||--o{ APPLICATIONS : submits
  JOBS o|--o{ INTERVIEWS : relates_to
  APPLICATIONS o|--o{ INTERVIEWS : relates_to
  AUTH_USER ||--o{ DEPARTMENTS : owns
  AUTH_USER ||--o{ EMPLOYEES : employs
  DEPARTMENTS o|--o{ EMPLOYEES : groups
  AUTH_USER o|--o{ EMPLOYEES : linked_to
  EMPLOYEES ||--o{ LEAVE_REQUESTS : has
  AUTH_USER ||--o{ LEAVE_REQUESTS : company
  AUTH_USER o|--o{ LEAVE_REQUESTS : requests
  AUTH_USER ||--o{ PAYROLL_RUNS : owns
  PAYROLL_RUNS ||--o{ PAYSLIPS : contains
  EMPLOYEES ||--o{ PAYSLIPS : receives
  AUTH_USER ||--o{ PAYSLIPS : company
  AUTH_USER o|--o{ PAYSLIPS : employee_user
  AUTH_USER ||--o{ CONVERSATIONS : employer
  AUTH_USER ||--o{ CONVERSATIONS : candidate
  JOBS o|--o{ CONVERSATIONS : context
  CONVERSATIONS ||--o{ MESSAGES : contains
  AUTH_USER ||--o{ MESSAGES : sends
  AUTH_USER o|--o{ NOTIFICATIONS : recipient
  AUTH_USER ||--o{ OFFERS : employer
  AUTH_USER ||--o{ OFFERS : candidate
  JOBS o|--o{ OFFERS : relates_to
  APPLICATIONS o|--o{ OFFERS : relates_to
  AUTH_USER ||--o{ RECRUITER_SEATS : company
  AUTH_USER o|--o{ RECRUITER_SEATS : recruiter
  AUTH_USER o|--o{ AUDIT_LOGS : actor
  EMPLOYEES ||--o{ EMPLOYEE_EVENTS : has
  AUTH_USER ||--o{ EMPLOYEE_EVENTS : company
```

The database has actual foreign keys for the relationships noted in the data dictionary. In particular, `interviews.employer_id` and `interviews.candidate_id` are UUID columns without declared `auth.users` foreign keys in the checked-in migration.

## 2. Tables and important columns

Unless stated otherwise, IDs are UUIDs. `created_at` defaults to `now()` on the tables that declare it. `updated_at` and its update trigger exist only on the tables noted by their migrations. The primary key, timestamps, and foreign keys are stated explicitly where material.

### `profiles`

- `id` is the primary key and references `auth.users(id)` with delete cascade; `email` is required.
- Identity/account: `full_name`, `account_type` (`talent` or `company`, default `talent`), `company_name`, `headline`, `phone`, `location`, `country`, `open_to`, `bio`.
- Talent: `skills text[]`, `years_experience`, `recent_employer`, `salary_expectation`, `profile_status`, `education_level`, `certifications text[]`, `languages text[]`, `industry`, `availability`, `trust_score` (default 50).
- Files/verification: `avatar_url`, `cv_url`, `cv_filename`, CAC document URL/filename/upload timestamp/status/rejection reason, and ID document URL/filename/upload timestamp/status/rejection reason. `id_status` uses `verification_status`; `cac_status` is text.
- Account preferences: `subscription_tier` (`free`, `pro`, `enterprise`; default `free`), `timezone`, `language`, `currency`, `notification_prefs jsonb`, `privacy_prefs jsonb`.
- Administration: `suspended boolean` (default false).
- `created_at`, `updated_at`; the profile update trigger touches `updated_at`.

### `user_roles`

`id`, `user_id` → `auth.users(id)` (cascade), `role app_role`, `created_at`; unique constraint on `(user_id, role)`. Roles: `super_admin`, `admin`, `employer`, `talent`.

### `jobs`

`id`, `employer_id` → `auth.users(id)` (cascade), `title`, `company`, `location`, `type`, `salary`, `description`, `tags text[]`, `status text` (default `published`), `country`, `state`, `city`, `work_mode`, `employment_type`, `industry`, `salary_min`, `salary_max`, `salary_currency`, `min_experience`, `education_required`, `languages text[]`, `featured boolean`, `created_at`, `updated_at`. `work_mode` defaults to `onsite`; `employment_type` defaults to `full_time`. Indexes cover country, industry, and `(status, created_at DESC)`.

### `applications`

`id`, `job_id` → `jobs(id)` (cascade), `applicant_id` → `auth.users(id)` (cascade), `status text` (default `applied`), `cover_note`, `created_at`, `updated_at`; unique `(job_id, applicant_id)`. The UI uses stages `applied`, `shortlisted`, `interview`, `offer`, `hired`, and `rejected`; the database column itself is text rather than an enum.

### `interviews`

`id`, nullable `job_id` → `jobs(id)` (cascade), nullable `application_id` → `applications(id)` (cascade), `employer_id uuid`, `candidate_id uuid`, `scheduled_at`, `location`, `meeting_url`, `notes`, `status text` (default `scheduled`), `created_at`, `updated_at`. Employer and candidate IDs have no declared foreign key in the checked-in migration.

### Workforce and payroll

- **`departments`:** `id`, `company_id` → `auth.users(id)` (cascade), `name`, `description`, `created_at`, `updated_at`.
- **`employees`:** `id`, `company_id` → `auth.users(id)` (cascade), nullable `user_id` → `auth.users(id)` (set null), `full_name`, `email`, `job_title`, nullable `department_id` → `departments(id)` (set null), `employment_type`, `status`, `country`, `start_date`, `end_date`, `salary_amount`, `currency`, `pay_frequency`, `staffing_commission_rate`, `created_at`, `updated_at`. Indexes cover `company_id` and `user_id`.
- **`leave_requests`:** `id`, `employee_id` → `employees(id)` (cascade), `company_id` → `auth.users(id)` (cascade), nullable `requester_id` → `auth.users(id)` (set null), `leave_type`, `start_date`, `end_date`, `reason`, `status`, `review_note`, `created_at`, `updated_at`.
- **`payroll_runs`:** `id`, `company_id` → `auth.users(id)` (cascade), `period_label`, `pay_date`, `pay_frequency`, `currency`, `status`, `total_gross`, `total_net`, `total_commission`, `created_at`, `updated_at`.
- **`payslips`:** `id`, `payroll_run_id` → `payroll_runs(id)` (cascade), `employee_id` → `employees(id)` (cascade), `company_id` → `auth.users(id)` (cascade), nullable `user_id` → `auth.users(id)` (set null), `currency`, `gross_pay`, `allowances`, `bonus`, `overtime`, `tax`, `deductions`, `staffing_commission`, `net_pay`, `created_at`, `updated_at`.
- Indexes also cover leave requests/payroll runs by company, payslips by payroll run and user. Update triggers touch timestamps on these workforce/payroll tables.

### Messaging and notifications

- **`conversations`:** `id`, `employer_id` and `candidate_id` → `auth.users(id)` (cascade), nullable `job_id` → `jobs(id)` (set null), `subject`, `last_message_at`, `created_at`, `updated_at`; unique `(employer_id, candidate_id, job_id)`.
- **`messages`:** `id`, `conversation_id` → `conversations(id)` (cascade), `sender_id` → `auth.users(id)` (cascade), `body`, `read_at`, `created_at`; index `(conversation_id, created_at)`.
- **`notifications`:** `id`, nullable `user_id` → `auth.users(id)` (cascade), `type`, `title`, `body`, `link`, `read_at`, `created_at`; index `(user_id, created_at DESC)`. A null `user_id` is used for broadcasts.

### Offers, recruiter seats, audit, and lifecycle

- **`offers`:** `id`, `employer_id` and `candidate_id` → `auth.users(id)` (cascade), nullable `job_id` → `jobs(id)` (set null), nullable `application_id` → `applications(id)` (set null), `job_title`, `salary_amount`, `currency`, `pay_frequency`, `employment_type`, `start_date`, `message`, `status`, `responded_at`, `created_at`, `updated_at`.
- **`recruiter_seats`:** `id`, `company_id` → `auth.users(id)` (cascade), nullable `recruiter_id` → `auth.users(id)` (set null), `email`, `full_name`, `title`, `can_post_jobs`, `can_manage_candidates`, `can_manage_payroll`, `status`, `created_at`, `updated_at`; unique `(company_id, email)`.
- **`audit_logs`:** `id`, nullable `actor_id` → `auth.users(id)` (set null), `action`, `entity`, `entity_id`, `metadata jsonb`, `created_at`; index `created_at DESC`. Authenticated insert is allowed for the actor's own ID; only admin roles can select. The migration grants no update/delete permission to authenticated users.
- **`employee_events`:** `id`, `employee_id` → `employees(id)` (cascade), `company_id` → `auth.users(id)` (cascade), `event_type`, `effective_date`, `title`, `notes`, `rating`, `created_at`, `updated_at`.

## 3. Enumerated types

- `app_role`: `super_admin`, `admin`, `employer`, `talent`.
- `account_type`: `talent`, `company`.
- `employment_type`: `full_time`, `part_time`, `contract`, `freelance`, `internship`, `apprenticeship`, `temporary`, `seasonal`, `gig`, `volunteer`.
- `pay_frequency`: `hourly`, `daily`, `weekly`, `bi_weekly`, `monthly`, `contract`.
- `employee_status`: `probation`, `active`, `on_leave`, `suspended`, `resigned`, `terminated`.
- `leave_type`: `annual`, `sick`, `maternity`, `paternity`, `unpaid`, `compassionate`, `study`.
- `request_status`: `pending`, `approved`, `rejected`, `cancelled`.
- `payroll_status`: `draft`, `pending_approval`, `approved`, `paid`, `cancelled`.
- `notification_type`: `system`, `application`, `interview`, `offer`, `message`, `payroll`, `verification`, `broadcast`.
- `offer_status`: `sent`, `accepted`, `declined`, `withdrawn`, `expired`.
- `education_level`: `none`, `primary`, `secondary`, `vocational`, `diploma`, `bachelor`, `master`, `phd`, `professional`.
- `verification_status`: `not_submitted`, `pending`, `approved`, `rejected`.
- `work_mode`: `onsite`, `remote`, `hybrid`.
- `lifecycle_event_type`: `promotion`, `transfer`, `probation_update`, `disciplinary`, `performance_review`, `contract_change`, `resignation`, `termination`, `exit_interview`.
- `seat_status`: `invited`, `active`, `revoked`.

## 4. Access-control notes

All listed application tables have row-level security enabled in the migrations. Policy intent and current limits:

- `profiles`: owner and administrators, plus people related through applications, conversations, offers, interviews, employment records, or recruiter seats. Users can update their own profile; administrators have an update policy.
- `user_roles`: users can read their own role rows; administrators can read all roles; super admins manage role rows.
- `jobs`: anonymous/authenticated visitors can select published jobs; employers manage their own jobs; admins have platform oversight. A database trigger blocks publishing unless employer CAC is approved.
- `applications`: applicants and the relevant job employer can read/update in policy scope; applicants can create their own application; admins can read all.
- `interviews`, offers, conversations/messages, notifications: access is scoped to the employer/candidate/recipient participants or admin roles according to each table's policies.
- Workforce tables: company records are scoped to `company_id`; employee/requester policies provide limited self-reads or requests where defined; admins have the selected read policies in migrations.
- Recruiter seats: company rows are managed where `company_id = auth.uid()`; a linked recruiter may read their own seat. Capability booleans are data only and are not universally checked by other table policies.
- `audit_logs`: admin read; authenticated insert only when `actor_id = auth.uid()`; no authenticated update/delete grant in the migration.

## 5. Storage references

Checked-in storage policies refer to buckets named `avatars`, `cvs`, and `cac-documents`. Avatar object reads are allowed by the avatar read policy; CVs are owner-only; CAC objects have owner access and admin read policy. These migrations define object policies but do not create bucket records, so verify bucket existence and privacy settings in the target Cloud environment.

## 6. Schema gaps against the product brief

The brief calls for soft deletes, branches, teams, contracts, attendance, loans, payment history, tax configuration, comprehensive identity verification, and support/security case management. These are not represented by complete tables/workflows in the current migration set. Do not infer them from nearby fields such as employee events or profile verification metadata.