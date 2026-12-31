# LEAF product requirements

**Product:** LEAF  
**Company:** 4GO Technology LTD  
**Audience:** global job seekers, companies/recruiters, and platform administrators  
**Last checked against repository:** 2026-12-27

## 1. Product summary

LEAF is intended to connect employers and workers through AI-supported recruitment and provide a shared workspace for hiring and workforce administration. The product brief positions LEAF as more than a job board: recruitment, employment, payroll, onboarding, and workforce analytics are part of the long-term product direction.

The product name is LEAF. 4GO Technology LTD is the company behind it. “LEAF” represents career growth and the search for greener pastures.

## 2. Product goals

1. Help job seekers present their skills, find suitable work, and manage applications and offers.
2. Help companies find candidates, run an auditable hiring workflow, and manage employees.
3. Apply AI to writing, matching, screening, coaching, and recruitment insights, with appropriate plan and access checks.
4. Support global work types, locations, compensation currencies, and workforce workflows over time.
5. Protect private profile, employment, and administrative data with authenticated access and database-enforced policies.

## 3. Users and capabilities

Status key: **Implemented** means the checked-in app includes the described screen or operation; **Partial** means only a subset or data foundation exists; **Future requirement** means it is in the product brief but is not represented as a complete workflow in this repository.

### Job seekers / talent

| Capability | Status | Current scope |
| --- | --- | --- |
| Account and profile | Implemented | Email/password and Google sign-in flows; profile details are read and written in Cloud. |
| CV and avatar | Implemented | CV and avatar uploads use Cloud Storage; the profile stores the object path or URL. |
| Job search | Implemented | Published jobs with keyword, location, work mode, employment type, industry, education, salary, and experience filters. |
| Applications | Implemented | Apply to a job, review application history, and see statuses. Application uniqueness is per job and applicant. |
| Interviews, offers, messages, notifications | Implemented | Talent-facing screens use interview, offer, conversation/message, and notification records. |
| AI career tools | Implemented | CV builder, cover letter, interview practice, career coach, resume optimizer, skills-gap analysis, and salary recommendation. Server access is Pro/Enterprise-gated; admins bypass the tier gate. |
| Government ID verification | Partial | ID metadata/status fields exist in the profile schema; a complete face-verification and user verification workflow is not evidenced by the current screens. |
| Employment and payroll self-service | Partial | Employee and payslip records can reference a user, but the current navigation does not provide a complete talent-side payroll/payslip or onboarding-document workflow. |
| Email verification, phone verification, face verification | Future requirement | Email confirmation depends on Cloud Auth configuration; phone and face verification are explicitly future items in the product brief. |

### Companies and recruiters

| Capability | Status | Current scope |
| --- | --- | --- |
| Company account and CAC review | Implemented | Company profile supports CAC document metadata and a pending/approved/rejected review state. A database trigger blocks publishing jobs unless the company's CAC status is approved. |
| Job creation and lifecycle | Implemented | Create jobs, save drafts, publish, pause/close through status updates, and delete an owned job. Job fields support global search metadata. |
| Candidate pipeline | Implemented | Review applicants, move application stages, use AI shortlisting, and schedule interviews. |
| Offers and communication | Implemented | Create and manage offers, message candidates, and send in-app notifications. |
| Recruiter seats | Partial | The company screen creates seat records and edits status/capability flags. It does not itself send an invitation or create an Auth account. The current row policies scope company ownership but do not enforce each seat capability flag across job, candidate, or payroll operations. |
| Departments and workforce | Implemented | Departments, employees, employment statuses, leave requests, employee lifecycle events, payroll runs, and payslips are persisted in Cloud. |
| Payroll | Partial | The UI creates and approves payroll runs, marks runs paid/cancelled, and displays payslips. Current calculation code estimates monthly gross from stored pay frequency, withholds a fixed 10% tax, and calculates a staffing commission from the employee rate. This is not a jurisdiction-specific tax engine and does not execute a payment transfer. |
| Analytics | Partial | Company analytics show current hiring/workforce/payroll data and can request AI recruitment insights. Advanced forecasting, retention, revenue, and subscription analytics are not evidenced as complete workflows. |
| Company billing and subscription purchase | Future requirement | Plan tiers are stored and AI is gated, but no completed subscription checkout or recruiter billing workflow is present in the checked-in app. |
| Attendance, branches, teams, contracts, wallet, e-sign | Future requirement | These are in the product brief; no complete matching schema and user workflow is present for them. |

### Super administrators and administrators

| Capability | Status | Current scope |
| --- | --- | --- |
| Admin dashboard and access | Implemented | `/admin` is guarded in the client and the signed-in super admin is routed to it as the home page. Database role policies provide access to administrative records. |
| User and company oversight | Implemented | Review users, suspend/unsuspend accounts, change plan tier, assign/revoke admin role, and review CAC submissions. |
| Job/application oversight | Implemented | View platform jobs and applications and update job status. |
| Audit log and broadcasts | Implemented | View recent audit records and create a platform-wide in-app notification. |
| Job-seeker identity review | Partial | ID verification fields exist, but the admin workflow shown in the app focuses on company CAC review. |
| Support staff, fraud case management, blacklist, system settings, AI configuration | Future requirement | Listed in the product brief; no complete admin workflows are represented in current checked-in routes. |

## 4. Core product workflows

### Hiring

Company account → submit CAC evidence → administrator reviews → approved company creates and publishes job → talent searches and applies → company reviews candidates and moves application stage → schedules interview → sends offer → talent accepts or declines → company records employee → workforce and payroll workflows.

Current implementation covers job posting, applications, candidate review, interviews, offers, and workforce records. Automated AI job distribution, external calendar integration, e-signature, structured onboarding checklists, and completed hire-to-pay automation remain future requirements.

### Talent profile and job search

Sign up or sign in → complete profile → upload CV → filter published jobs → apply → track applications → communicate with recruiter → review interviews and offers. AI tools may be used by eligible accounts through the AI Studio.

### Workforce and payroll

Company creates departments and employee records → records leave and lifecycle events → creates a payroll run → reviews/approves it → marks it paid and views its payslips. Current payroll is an in-app recordkeeping and calculation workflow only; payment execution and compliant regional tax calculations are not established by this implementation.

## 5. Business and access rules

- Job seekers have a Free tier; Pro and Enterprise tiers unlock AI tools. The server checks the profile tier and allows admins/super admins regardless of tier.
- The database profile tier is constrained to `free`, `pro`, or `enterprise`; a trigger prevents non-admin users from changing their own tier.
- A company must have approved CAC status before its job can be published.
- Public visitors can read published jobs. Other data access is governed by authentication and row-level policies.
- Profile rows are readable by the owner, administrators, and users with a qualifying app relationship (such as an application, conversation, offer, interview, employee relationship, or recruiter seat).
- The product brief calls for recruiter permissions by seat. Capability flags are stored, but the current database policies do not apply those flags to every operation; do not treat them as a complete authorization boundary.
- Current role types are `talent`, `employer`, `admin`, and `super_admin` at the data layer. The UI distinguishes talent and company accounts; super admins have cross-workspace UI access.

## 6. Search and supported categories

The current job schema supports country, state, city, work mode, employment type, industry, salary range/currency, minimum experience, education requirement, languages, and a featured flag. The job seeker search UI exposes the filters documented in the capability table; the database fields are broader than any one screen.

The product brief calls for global professional and skilled-trade work, including healthcare, agriculture, hospitality, construction, domestic work, and other legitimate categories. This is a product requirement, not a guarantee of current taxonomy validation or curated listings.

## 7. AI capability catalog

The current server-function catalog contains 12 tools: AI job-description writing, CV parsing, job match scoring, candidate shortlisting, CV building, cover-letter writing, interview question/answer coaching, career coaching, resume optimization, skills-gap analysis, salary recommendation, and company recruitment insights. These functions require authentication and a Pro/Enterprise tier or admin role. AI outputs are advisory and must not be represented as verified facts, hiring decisions, market data, or legal/payroll advice.

AI fraud detection, automated job distribution, AI configuration controls, and predictive forecasting remain future requirements unless separately implemented and documented.

## 8. Non-functional requirements

The product brief requires responsive and accessible UX, modular and strongly typed code, secure-by-default access, auditability, global support, maintainability, and scalability. The current stack and database policies provide some of these foundations, but this document does not certify performance, accessibility conformance, regulatory compliance, production monitoring, rate limiting, encryption configuration, or disaster recovery.

## 9. Explicitly not claimed as delivered

The source brief mentions NestJS, Prisma, REST/Swagger, Redis, BullMQ, Docker, GitHub Actions, a Next.js frontend, integrated wallet, push/SMS, face verification, comprehensive attendance, and broad platform operations. Those are not the current checked-in architecture or a complete shipped workflow. The app currently uses TanStack Start and Supabase. Reclassify any item only after implementation is present and verified.