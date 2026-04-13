# AGENTS.md

> Engineering operating rules for AI agents and developers working in this backend.
> Stack: **NestJS + TypeScript**
> Goal: **production-grade backend code with clear module boundaries**

---

## 1. Purpose

This file defines how backend code must be designed, implemented, validated, and reviewed in `apps/api`.

The standard is:

- correct
- modular
- typed
- testable
- observable
- safe to change

When rules conflict, prefer:

1. correctness
2. simplicity
3. explicitness
4. modularity
5. consistency with the codebase

---

## 2. Core Architectural Rules

### 2.1 Module-first design

Every backend feature must belong to a clear NestJS module.

Prefer:

- cohesive modules
- clear public surfaces
- explicit dependencies

Avoid:

- god modules
- shared business dumping grounds
- broad exports
- circular dependencies

### 2.2 Controllers are transport layers

Controllers should:

1. receive request input
2. validate input with DTOs or pipes
3. delegate to services
4. shape the HTTP response when needed

Controllers must not own:

- business rules
- complex orchestration
- direct ORM access
- large transformation logic

### 2.3 Services own use-case logic

Services should implement business workflows.

Split services when responsibilities diverge, especially across:

- orchestration
- persistence
- auth
- notifications
- integrations

### 2.4 Keep infrastructure out of domain logic

Do not mix business rules with:

- HTTP concerns
- ORM details
- queue adapter details
- provider SDK details

---

## 3. Default Structure

Use this as the default direction unless there is a justified reason not to:

```txt
src/
  main.ts
  app.module.ts
  common/
  config/
  modules/
  database/
  integrations/
  jobs/
```

Meaning:

- `common/` is only for true cross-cutting technical concerns.
- `config/` owns validated, typed config.
- `modules/` owns business features.
- `database/` owns low-level persistence infrastructure.
- `integrations/` owns third-party service adapters.
- `jobs/` owns processors, schedulers, and background workflows.

Do not treat this as a license to create empty folders up front. Add structure when the code earns it.

---

## 4. Validation, Types, and Errors

Rules:

- Validate all external input at the boundary.
- Do not use `any` for request bodies or important contracts.
- DTOs are transport contracts, not business models by default.
- Do not expose raw persistence models blindly as API responses.
- Use Nest exceptions intentionally and distinguish validation, auth, permission, not-found, conflict, and unexpected failures.
- Never swallow unexpected errors silently.

---

## 5. Persistence and Integration Rules

Rules:

- Controllers must not talk directly to the database.
- Repositories are useful when query logic is non-trivial or reused.
- Do not over-abstract simple persistence flows just to look "clean."
- Keep provider SDK usage inside dedicated integration modules or services.
- Translate provider failures into app-level meaning.
- Make retries, timeouts, and idempotency explicit for external calls and background jobs.

---

## 6. Auth and Background Work

Rules:

- Keep auth in a dedicated module.
- Derive identity from trusted auth context, never raw client input.
- Keep sensitive flows explicit, especially password reset, email verification, token rotation, and role changes.
- Keep async work explicit in jobs, queues, or processors.
- Job payloads must be typed and stable.
- Idempotency is required wherever retries or duplicate delivery are plausible.

---

## 7. Static Analysis and Module Surfaces

This app is small enough that dead-code cleanup should stay aggressive and module boundaries should stay obvious.

Rules:

- Treat `src/main.ts`, `app.module.ts`, and intentionally wired Nest modules as explicit entrypoints when configuring repo-level dead-code tooling.
- Keep module public surfaces narrow so unused providers, DTOs, and services are easier to detect and remove.
- When introducing a new backend runtime surface such as jobs, integrations, schedulers, or queue processors, update static-analysis configuration intentionally instead of muting whole folders.
- Prefer deleting stale modules and exports over preserving speculative backend scaffolding.

---

## 8. Verification

A backend task is not done until the relevant checks have passed.

Run when relevant:

- `pnpm --filter @repo/api lint`
- `pnpm --filter @repo/api typecheck`
- `pnpm --filter @repo/api test`
- `pnpm --filter @repo/api test:e2e`
- `pnpm --filter @repo/api build`

Bug fixes are incomplete unless the broken path is verified.

---

## 9. Anti-Patterns to Reject

Do not introduce:

- fat controllers
- mega-services
- direct ORM calls in controllers
- unvalidated request boundaries
- `common/` as a junk drawer
- circular module dependencies
- raw provider SDK usage scattered across business logic
- config reads scattered throughout the app
- exception swallowing

---

## 10. Final Rule

Choose the design that is easier to test, easier to reason about, and easier to extend safely.

Do not optimize for cleverness.
Optimize for clear ownership and low operational surprise.
