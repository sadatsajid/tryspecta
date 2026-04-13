<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes. APIs, conventions, and file structure may differ from stale model knowledge. Read the relevant guide in `node_modules/next/dist/docs/` before writing code and heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# AGENTS.md

> Engineering operating rules for AI agents and developers working in this frontend.
> Stack: **Next.js App Router + TypeScript**
> Goal: **production-grade frontend code with tight server/client boundaries**

---

## 1. Purpose

This file defines how code should be structured, implemented, and verified in `apps/web`.

The standard is:

- correct
- readable
- typed
- bounded
- verifiable
- aligned with App Router architecture

When rules conflict, prefer:

1. correctness
2. simplicity
3. explicitness
4. minimal client surface
5. consistency with the existing app

---

## 2. Current App Reality

Build against the repo that exists, not an imaginary future structure.

Today this app is:

- a Next.js App Router app
- rooted under `apps/web/app`
- using the `@/*` alias defined locally in `tsconfig.json`
- sharing cross-app contracts through workspace packages when needed

Do not force a large `src/features` architecture into the app unless the task is explicitly a structural migration.

---

## 3. Core Architectural Rules

### 3.1 Default to Server Components

Everything is a Server Component by default.

Use Client Components only when needed for:

- event handlers
- browser APIs
- client hooks
- local interactive state
- effects

Do not place `"use client"` higher than necessary.

### 3.2 Keep route files thin

Files in `app/` should focus on:

- route composition
- layout composition
- metadata
- loading, error, and not-found boundaries
- wiring UI to feature or data modules

Do not bury business logic, heavy mapping, or repeated fetch logic in:

- `page.tsx`
- `layout.tsx`
- `route.ts`

### 3.3 Keep boundaries explicit

Separate:

- rendering
- validation
- data access
- mapping
- caching and revalidation
- side effects

Shared code must earn its place. Do not create giant `utils/`, `hooks/`, or `types/` dumping grounds.

---

## 4. Import and Ownership Rules

Rules:

- Prefer the `@/*` alias over deep relative imports.
- Keep feature-specific code local unless it is truly shared.
- Do not import server-only code into client modules.
- Use `server-only` in modules that touch secrets, privileged logic, or backend-only resources.
- Do not let browser-only code leak into server modules.
- Import shared contracts from workspace packages when the contract is cross-app.

---

## 5. Data and Validation Rules

Rules:

- Fetch on the server by default.
- Validate all untrusted input at the boundary.
- Use one consistent runtime validation approach. `zod` is the default fit here because the repo already has shared validators.
- Do not trust external API payloads blindly.
- Map raw backend or third-party shapes before spreading them through UI code.
- Pass minimal serializable props from server to client components.

Server actions and route handlers should:

1. validate input
2. authorize if needed
3. call the right server-side logic
4. return a stable result
5. revalidate intentionally when required

---

## 6. Performance and UX Rules

Rules:

- Keep client bundle growth under control.
- Keep interactive boundaries small.
- Do not memoize blindly.
- Handle meaningful loading, empty, error, and success states.
- Accessibility is mandatory for interactive UI.

---

## 7. Static Analysis and Entrypoints

This app uses framework-owned entrypoints and file conventions.

Rules:

- Treat `app/**/page.tsx`, `layout.tsx`, `route.ts`, `loading.tsx`, `error.tsx`, and similar App Router files as framework entrypoints when configuring dead-code tooling.
- Keep server-only modules explicit with `server-only` so tooling and humans can see the boundary.
- When introducing a new route convention or app-level bootstrap path, update static-analysis configuration instead of suppressing whole directories.
- Prefer deleting truly unused components, helpers, and feature files instead of hiding them behind broad ignore patterns.

---

## 8. Verification

A frontend task is not done because the page renders once.

Run when relevant:

- `pnpm --filter @repo/web lint`
- `pnpm --filter @repo/web typecheck`
- `pnpm --filter @repo/web build`

Also verify the changed route or user flow manually when behavior is visual, interactive, or boundary-sensitive.

Do not claim tests were run if the app does not actually define them.

---

## 9. Anti-Patterns to Reject

Do not introduce:

- massive `page.tsx` files
- broad `"use client"` at the page or layout level without need
- unvalidated server actions
- raw API shapes leaking everywhere
- careless `as` assertions hiding contract problems
- shared junk drawers
- route handlers mixing transport, business logic, and data access in one place

---

## 10. Final Rule

Choose the solution that is more local, more explicit, and easier to delete later.

Do not optimize for cleverness.
Optimize for clear boundaries and low maintenance cost.
