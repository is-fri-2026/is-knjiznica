# Instructions for AI coding assistants

<!--
Many AI coding tools read this file automatically (some use CLAUDE.md or
.github/copilot-instructions.md: you can symlink or copy it). Keep it short and up to date.
-->

## Project
Shelfie: a system for small informal libraries (student dorms, clubs). Members search the catalogue and borrow, reserve and renew books on the web or phone; curators manage the collection and loans. Roles are per library (member, curator, admin).

## Stack and versions
<!-- Exact versions matter: assistants often mix APIs from different versions. -->
- Backend + web: Nuxt 4.7 (Vue 3.5, Nitro 2.14, h3 1.x) in `src/web`, Bun 1.x (package manager and script runner; production server runs on Node 24), TypeScript 6 (not 7: vue-tsc and typescript-eslint don't support it yet)
- UI: Nuxt UI 4 (Tailwind CSS 4, includes @nuxt/fonts and @nuxt/icon), VueUse 15
- Auth: nuxt-auth-utils (cookie session for web) + jose JWT bearer tokens (mobile, agent)
- Authorization: nuxt-authorization (abilities in `shared/utils/abilities.ts`, used by server and UI)
- Database / ORM: PostgreSQL, Drizzle ORM **1.0 RC** (`drizzle-orm@rc`, relational queries v2 with `defineRelations`, `drizzle-orm/zod`), node-postgres driver
- Validation: Zod 4
- API docs: @scalar/nuxt at `/docs`, rendering `docs/api/openapi.yaml`
- Mobile: not decided yet (`mobile/`)
- Test framework: Vitest 5

## Structure
- `src/web/` — Nuxt app: `app/` (Vue), `server/` (API), `shared/` (code used by both)
  - `server/api/` — route handlers: validate input, call a service, return a DTO
  - `server/services/` — business logic and authorization
  - `server/db/` — Drizzle schema, relations, migrations (`*_rules` = hand-written triggers), `seed-data.ts`/`seed.ts`
  - `server/utils/` — auto-imported helpers: `useDb`, `problem`/`badRequest`/`forbidden`/…, `readValid`/`queryValid`/`paramsValid`, `pageWindow`/`toPage`, `requireAuthUser`, `requireLibraryAccess`/`getLibraryAccess`, `rethrowDbError`, `signAccessToken`/`verifyAccessToken`, `logger`
  - `shared/` — abilities (`viewCatalog`, `manageCollection`, `renewLoan`, …), `hasRole`, `paginationQuery`, `ProblemDetails`, `Page<T>`
  - `app/` — `$api`/`useApi` (401 → login), `getProblem`/`problemMessage`/`toFormErrors`, `auth` route middleware
- `mobile/` — mobile app
- `docs/` — documentation; `docs/api/openapi.yaml` is the API contract
- `api-tests/` — HTTP request files

## Commands
All in `src/web` unless noted.
- Database: `docker compose up -d db` (repo root), then `bun run db:migrate`
- Run: `bun run dev` (copy `.env.example` to `.env` first)
- Full stack in Docker: `docker compose up --build` (repo root)
- Migrations: `bun run db:generate` after changing `server/db/schema.ts`, then `bun run db:migrate`
- Demo data: `bun run db:seed` (`--reset` to wipe first; password `shelfie-demo`)
- Test: `bun run test` (DB tests in `test/db` run on in-process PGlite, no Docker)
- Lint/format: `bun run lint` / `bun run lint:fix`; types: `bun run typecheck`

## Conventions
- API errors are RFC 9457 Problem Details: throw `problem()` helpers, never return error objects by hand.
- Collections take `?page=&pageSize=` (`paginationQuery`) and return `Page<T>`.
- Every handler gets the caller via `requireAuthUser(event)` (works for both cookie and bearer, 401 if missing), then `const { user, access } = await requireLibraryAccess(event, libraryId)` and `await authorize(event, ability, access, ...)`. Full matrix: `docs/permissions.md`. Blocked members keep read access only. Non-members get 404, members without the role 403. In Vue, hide actions with `<Can :ability :args>`.

## Rules
- Keep `docs/api/openapi.yaml` in sync with every API change.
- Business logic goes in the service layer, not in controllers/endpoints.
- Use DTOs for API input/output, never database entities.
- Every endpoint enforces authorization on the server (role **and** ownership).
- Never hard-code secrets; read configuration from the environment.
- Add or update tests for every behaviour change; never weaken a test to make it pass.
- Use schema changes only through migrations.
- Wrap writes that may hit a constraint/trigger in `.catch(rethrowDbError)` (→ 409).
