# Monorepo Blueprint

This document gives a current-state overview of the TrySpecta monorepo, the runtime boundaries it enforces, and how code-health tooling should fit into that shape.

It is intentionally practical:

- what exists today
- who owns what
- how code is allowed to flow
- where CI should enforce quality
- when stronger architecture tooling is actually justified

---

## 1. At a Glance

TrySpecta is a `pnpm` + `turbo` monorepo organized by runtime responsibility, not by shared abstractions.

```txt
.
├── apps/
│   ├── web/        Next.js 16 App Router storefront
│   ├── api/        NestJS 11 HTTP API
│   └── worker/     Async/background runtime (currently minimal)
├── packages/
│   ├── types/      Shared compile-time contracts
│   └── validators/ Shared runtime schemas
├── docs/
│   └── monorepo-blueprint.md
├── AGENTS.md
├── DESIGN.md
└── turbo.json
```

The repo is already following the right default architecture:

- UI lives in `apps/web`
- HTTP and orchestration live in `apps/api`
- background work belongs in `apps/worker`
- cross-runtime contracts live in `packages/types`
- cross-runtime validation lives in `packages/validators`

That is a healthy monorepo boundary for a startup codebase because it keeps ownership clear without over-abstracting early.

---

## 2. Runtime Ownership

### `apps/web`

Owns:

- route composition
- browser-facing rendering
- server/client component boundaries
- server-side calls to the API
- form UX and user-facing state transitions

Must not own:

- backend business workflows
- database access
- queue orchestration
- internal imports from `apps/api`

### `apps/api`

Owns:

- HTTP transport
- domain workflows
- persistence orchestration
- authentication and authorization checks
- provider-facing backend logic

Must not own:

- browser rendering concerns
- frontend-only state
- UI components

### `apps/worker`

Owns:

- async processing
- retries and idempotent background flows
- long-running or out-of-band tasks

Today it is mostly a placeholder runtime. That is fine, but it means dependency drift is likely unless code-health checks stay honest.

### `packages/types`

Owns:

- TypeScript interfaces and types shared across runtimes
- transport contracts
- event payload shapes

Must not own:

- framework bootstrapping
- business logic
- helpers that are only incidentally reused

### `packages/validators`

Owns:

- Zod schemas for shared runtime validation

Must not own:

- app-specific logic
- persistence
- transport orchestration

---

## 3. Allowed Dependency Flow

The intended dependency graph is:

```txt
apps/web ----HTTP/contracts----> apps/api
    |                              |
    v                              v
packages/types              packages/types
packages/validators         packages/validators
    ^
    |
apps/worker ----------------/
```

Rules:

- apps may depend on shared packages
- packages must never depend on apps
- `apps/web` must never import internal modules from `apps/api`
- `apps/worker` must not depend on web/UI code
- cross-runtime coordination should happen through HTTP, shared contracts, or job/event payloads

Current state is good:

- shared package imports are explicit
- cross-app internal imports are not showing up
- the main boundary risk is future drift, not current chaos

---

## 4. Current Implementation Shape

### Frontend

`apps/web` is the most developed part of the monorepo right now.

Current structure centers on:

- `app/` for route files
- `components/` for reusable UI
- `features/` for domain-local behavior such as auth, cart, and catalog
- `lib/server/` for backend-facing server-only utilities

That is a reasonable shape for the current size of the app. It is not over-engineered, and it still preserves clean local boundaries.

### Backend

`apps/api` is following a modular Nest layout:

- `src/modules/` for business modules
- `src/prisma/` for Prisma integration
- `src/config/` for backend configuration helpers
- `src/swagger/` for HTTP documentation types

The backend is still small, which is good news. The current need is discipline, not another architecture layer.

### Worker

`apps/worker` is intentionally minimal right now.

That means:

- the runtime boundary is defined
- operational expectations are clear
- the implementation has not earned internal structure yet

Do not overbuild this runtime until real async workflows exist.

### Shared Packages

The shared packages are appropriately small and focused.

That is exactly where dead-code tooling will be most valuable, because unused exports and stale contracts are easy to accumulate in shared packages without noticing.

---

## 5. Build, Verification, and CI

### Current Root Commands

```txt
pnpm dev
pnpm build
pnpm lint
pnpm typecheck
```

`turbo` orchestrates these across workspaces.

### Current CI

The current GitHub Actions workflow runs:

1. install
2. lint
3. typecheck
4. build

This is a solid baseline, but it does not give repo-level dead-code enforcement.

### Missing Today

Current CI does not reliably catch:

- unused exports across files/packages
- orphaned source files
- stale package dependencies
- shared-package contract drift that still compiles

That is the gap `knip` should fill.

---

## 6. Code-Health Tooling Blueprint

### Recommendation

Add `knip` as the monorepo's repo-level dead-code and stale-dependency check.

Do not add `dependency-cruiser` yet.

Current implementation status:

- root scripts now include `pnpm knip`, `pnpm knip:production`, and `pnpm knip:ci`
- CI runs `pnpm knip:ci` in a non-blocking baseline phase
- workspace config lives in `knip.jsonc`

### Why `knip` Fits This Repo

The repo is:

- multi-app
- TypeScript-heavy
- based on shared contracts
- cleanly bounded already

That means the highest-value static-analysis problem is not architecture collapse. It is low-grade drift:

- unused exports
- dead files
- stale dependencies
- shared-package bloat

`knip` is the right tool for that problem.

### Why `dependency-cruiser` Is Not Needed Yet

`dependency-cruiser` becomes worth it when the repo starts showing one or more of these symptoms:

- repeated boundary violations
- circular dependencies
- too many packages or apps to reason about manually
- engineers bypassing contracts with internal imports

This repo is not there yet.

Adding it now would mostly create governance overhead ahead of the actual problem.

---

## 7. Knip Enforcement Model

Recommended rollout:

1. run `knip` in audit mode first
2. tune ignores and entrypoints until the output is mostly actionable
3. clean the initial backlog
4. add `knip` to CI as a dedicated job
5. make it blocking after the baseline is clean

Recommended blocking categories:

- unused production dependencies
- unused exports in shared packages
- dead internal modules
- orphaned source files

Recommended non-blocking or explicitly configured categories:

- framework entrypoint edge cases
- generated artifacts
- intentionally reserved files

---

## 8. Repo-Specific Caveats

### 8.1 Generated Artifacts in `src`

The shared packages currently contain generated JS and source maps under `src/`.

Examples:

- `packages/types/src/index.js`
- `packages/types/src/index.js.map`
- `packages/validators/src/index.js`
- `packages/validators/src/index.js.map`

This is not ideal for static analysis.

Why it matters:

- dead-code tools can report noise
- humans have to mentally filter source from generated output
- package ownership becomes less obvious

Preferred direction:

- keep authored source in `src/`
- emit compiled artifacts to `dist/`
- exclude generated output from repo-level analysis when needed

### 8.2 Next.js File-Based Entrypoints

`apps/web` uses App Router conventions such as:

- `page.tsx`
- `layout.tsx`
- `route.ts`

These are framework entrypoints, not ordinary imports.

Any dead-code enforcement must treat them as entrypoints instead of accidental orphans.

### 8.3 NestJS Bootstrapping

`apps/api/src/main.ts`, `app.module.ts`, and module wiring may look lightly referenced from a plain import-graph point of view, but they are operational entrypoints.

Static-analysis config must model that intentionally.

---

## 9. Decision Record

### Current Decision

- adopt `knip` for monorepo dead-code and stale-dependency enforcement
- do not adopt `dependency-cruiser` yet

### Revisit Trigger

Revisit `dependency-cruiser` when any of the following becomes true:

1. new apps or multiple additional shared packages are added
2. cross-boundary imports start appearing in reviews
3. circular dependencies become a recurring issue
4. CI needs architecture-rule enforcement, not just code-health enforcement

---

## 10. Practical Summary

If you need a quick mental model of this monorepo, it is this:

```txt
web = experience
api = behavior
worker = async execution
types = shared contracts
validators = shared runtime guarantees
```

And the current code-health stance should be:

```txt
lint/typecheck/build = baseline correctness
knip = repo-level dead-code enforcement
dependency-cruiser = later, only if architecture drift becomes real
```
