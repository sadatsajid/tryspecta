# AGENTS.md

> Engineering operating rules for AI agents and developers working in this monorepo.
> Stack: **Next.js + NestJS + TypeScript**
> Goal: **fast delivery with clear boundaries and low-regret architecture**

---

## 1. Purpose

This file defines the repo-wide rules that apply across all apps and shared packages.

The standard is not "it works on my machine."
The standard is:

- correct
- explicit
- bounded
- typed
- verifiable
- easy for another engineer to understand quickly

When rules conflict, prefer:

1. correctness
2. simplicity
3. explicitness
4. bounded ownership
5. consistency with the existing system

---

## 2. Repo Ownership

This repository is split by runtime responsibility.

- `apps/web` owns UI, route composition, rendering boundaries, and browser-facing experience.
- `apps/api` owns HTTP API behavior, domain workflows, persistence orchestration, and integration-facing backend logic.
- `apps/worker` owns async/background execution and long-running or out-of-band workflows.
- `packages/types` owns shared compile-time contracts only.
- `packages/validators` owns shared runtime validation only when contracts truly span apps.

Do not blur these boundaries casually.

---

## 3. Dependency Rules

Allowed direction:

```txt
apps -> packages
web -> api via HTTP/contracts, not internal imports
worker -> api/shared infrastructure via contracts, not UI imports
packages -> no app imports
```

Rules:

- Apps may import from shared packages.
- Packages must never import from apps.
- `apps/web` must not import backend internals from `apps/api`.
- Cross-app coordination must happen through explicit contracts, APIs, events, or shared packages.
- Do not create hidden coupling by copying internal file paths across app boundaries.

---

## 4. Shared Package Rules

Promote code into `packages/` only when it is actually shared and stable.

Put in `packages/types`:

- shared TypeScript types
- transport contracts
- event payload types

Put in `packages/validators`:

- Zod schemas or runtime validators for shared contracts

Do not put in shared packages:

- app-specific business logic
- UI components
- database access
- framework-specific bootstrapping
- "temporary" helpers that are only reused once

---

## 5. Planning and Execution

Plan before non-trivial work, especially when changing:

- architecture
- shared contracts
- auth
- data flow across apps
- caching or consistency behavior
- background job behavior

Before implementing, identify:

- which app or package owns the change
- whether the change crosses runtime boundaries
- what contracts are affected
- how the result will be verified

If the chosen design stops matching reality, re-plan instead of forcing a bad implementation through.

---

## 6. Validation and Verification

Untrusted input must be validated at the boundary where it enters the system.

That includes:

- HTTP requests
- server actions
- queue payloads
- webhook payloads
- external API responses when trust is low

A task is not done because code compiles.
A task is done when the relevant checks have passed.

Typical checks:

- lint
- typecheck
- unit or integration tests
- route or endpoint verification
- realistic manual validation where appropriate

---

## 7. Code Health and Static Analysis

Keep repo-level code-health enforcement aligned with the monorepo boundaries in [docs/monorepo-blueprint.md](/Users/asifsadat/Desktop/Sadat/Personal/Projects/tryspecta/docs/monorepo-blueprint.md).

Rules:

- Use `knip` for repo-level dead-code and stale-dependency enforcement.
- Treat file-based and framework bootstraps as explicit entrypoints in static-analysis config.
- When adding a new runtime entrypoint, route convention, module bootstrap, or shared package export surface, update the relevant analysis config instead of adding broad ignores.
- Do not commit generated build output into authored `src/` trees unless there is a strong reason and it is clearly accounted for in tooling.
- Do not add `dependency-cruiser`-style architecture enforcement unless boundary drift becomes a real recurring problem.

---

## 8. Anti-Patterns to Reject

Do not introduce:

- cross-app internal imports
- shared junk drawers
- duplicated contracts drifting between apps
- validation only in the UI
- silent fallbacks hiding broken logic
- `any` at important boundaries
- architecture docs that describe a system the repo does not actually have

---

## 9. App-Specific Rules

Use the local app guidance in addition to this file:

- [apps/web/AGENTS.md](/Users/asifsadat/Desktop/Sadat/Personal/Projects/tryspecta/apps/web/AGENTS.md)
- [apps/api/AGENTS.md](/Users/asifsadat/Desktop/Sadat/Personal/Projects/tryspecta/apps/api/AGENTS.md)

If local app guidance conflicts with this file, prefer the more specific app guidance unless it breaks a repo-wide boundary above.
