# LEAF living documentation

**Last checked:** 2026-12-27  
**Scope:** checked-in LEAF web app and its Supabase integration.

These documents describe what the repository currently implements and keep it distinct from the broader product requirements. They are a working reference, not a claim that every target capability is production-complete.

## Documents

- [Product requirements (PRD)](./PRD.md) — audiences, product workflows, current capabilities, and requirements that remain future work.
- [Entity relationship diagram (ERD)](./ERD.md) — the schema represented by checked-in database migrations, relationships, and access-policy summary.
- [API specifications](./API.md) — auth and data access patterns, AI server-function contracts, and the inactive legacy REST wrapper.

## Current architecture at a glance

- **Web app:** React + TypeScript on TanStack Start / TanStack Router, built with Vite.
- **UI:** Tailwind CSS v4 and the project's shadcn-style components.
- **Authentication and persistent data:** Supabase, using its PostgreSQL database, Auth, Storage, and the `@supabase/supabase-js` client from the application.
- **AI:** authenticated TanStack Start server functions call the Google Gemini API through `src/lib/ai.server.ts`.
- **Data access:** most domain reads and writes use the typed Cloud client directly from `src/routes/` and `src/lib/`. The project has no checked-in REST route under `src/routes/api/`.
- **Database change history:** `supabase/migrations/`; generated database types are in `src/integrations/supabase/types.ts`.

The original product brief names a NestJS/Prisma REST backend and Next.js frontend. Those are target technologies in the brief, not the current repository architecture. See the status notes in the PRD before treating a target requirement as delivered.

## How to keep these docs current

When a change affects product behavior, data, access, or an API contract:

1. Update the matching PRD capability or status when a user-facing workflow changes.
2. Update the ERD when a migration changes a table, enum, relation, constraint, index, storage policy, or row-level policy. Treat committed migrations as the schema source of truth; update generated types through the normal project workflow rather than editing them by hand.
3. Update the API spec when an auth flow, direct data operation, server function, or externally callable route changes.
4. Record any new limitation or unfinished workflow beside the affected requirement instead of describing intended behavior as shipped.
5. Re-check the docs against the source files named in each document. The checked-in migration history does not prove that every migration has already been applied to a live Cloud environment.

## Source-of-truth order

For code behavior, use the current route/library implementation. For the declared schema, use migrations and then generated types. For a live deployment's applied state, verify the Cloud environment separately; this documentation does not query production data or runtime settings.