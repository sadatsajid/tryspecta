# TrySpecta

TrySpecta is a PNPM + Turbo monorepo for a glasses-first ecommerce experience with virtual try-on as the core product bet.

The repository is organized around runtime boundaries:

- `apps/web` owns the browser-facing storefront and marketing/auth flows
- `apps/api` owns HTTP API behavior and backend orchestration
- `apps/worker` owns async/background processing
- `packages/types` owns shared TypeScript contracts
- `packages/validators` owns shared runtime validation

The long-term product direction is described in [smart-eyewear-tryon-mvp-spec.md](/Users/asifsadat/Desktop/Sadat/Personal/Projects/tryspecta/smart-eyewear-tryon-mvp-spec.md). The current codebase is an early foundation, so this README distinguishes between implemented functionality and planned scope.

## Current Status

What exists today:

- A Next.js 16 App Router marketing site in `apps/web`
- Styled routes for home, about, brands, glass categories, sign up, log in, forgot password, and reset password
- Shared branding, marketing navigation, and auth form components
- A NestJS API in `apps/api` with a typed `GET /health` endpoint
- A starter worker process in `apps/worker`
- Shared `HealthResponse` contract and Zod validator in workspace packages
- Local Postgres and Redis services via Docker Compose

What is not implemented yet:

- Real catalog data and product detail pages
- Auth backend integration
- Try-on upload, queueing, provider orchestration, and history
- Checkout, persistence, and background job flows
- Concrete environment configuration beyond the API `PORT`

## Tech Stack

- Monorepo: Turbo + PNPM workspaces
- Web: Next.js 16, React 19, TypeScript, CSS Modules
- API: NestJS 11, TypeScript, Jest
- Worker: TypeScript + `tsx`
- Shared validation: Zod
- Local infrastructure: Postgres 16 and Redis 7 via Docker Compose

## Repository Layout

```txt
.
├── apps/
│   ├── api/        NestJS API
│   ├── web/        Next.js storefront and marketing UI
│   └── worker/     Background worker entrypoint
├── packages/
│   ├── types/      Shared compile-time contracts
│   └── validators/ Shared runtime schemas
├── scripts/
│   └── dev-up.sh   Convenience script for local startup
├── DESIGN.md       Visual system and creative direction
└── smart-eyewear-tryon-mvp-spec.md
```

## Architecture Rules

This repo is opinionated about ownership:

- Apps may depend on shared packages.
- Packages must never depend on apps.
- `apps/web` must talk to backend behavior through HTTP/contracts, not API internals.
- Shared packages should contain stable contracts only, not app-specific business logic.
- Validation belongs at runtime boundaries, not just in the UI.

The canonical repo-wide rules live in [AGENTS.md](/Users/asifsadat/Desktop/Sadat/Personal/Projects/tryspecta/AGENTS.md), with app-specific guidance in [apps/web/AGENTS.md](/Users/asifsadat/Desktop/Sadat/Personal/Projects/tryspecta/apps/web/AGENTS.md) and [apps/api/AGENTS.md](/Users/asifsadat/Desktop/Sadat/Personal/Projects/tryspecta/apps/api/AGENTS.md).

## App Overview

### `apps/web`

The web app is the most developed part of the repo right now. It includes:

- A landing page composed from reusable marketing components
- Dedicated marketing pages for brands, glass categories, and about
- Auth shell pages for sign up, log in, forgot password, and reset password
- Centralized brand/category data in `lib/`
- Remote image support for Unsplash in `next.config.ts`

Important implementation notes:

- Uses the App Router under `apps/web/app`
- Defaults to Server Components and keeps client usage local to form components
- Uses the local `@/*` path alias
- Uses `Manrope` through `next/font`
- Has React Compiler enabled

### `apps/api`

The API is currently a thin NestJS service with the initial project wiring in place:

- `src/main.ts` boots the server on `PORT` or `3001`
- `src/app.controller.ts` exposes `GET /health`
- Tests are scaffolded with Jest and Supertest

This is the foundation for the future domain modules described in the MVP spec, but those modules have not been built yet.

### `apps/worker`

The worker currently contains a minimal startup entrypoint:

- `src/index.ts` logs readiness
- TypeScript build and watch scripts are already configured

It is ready to evolve into the async execution surface for try-on processing and scheduled cleanup jobs.

### Shared Packages

`packages/types` currently exports:

- `HealthResponse`

`packages/validators` currently exports:

- `HealthResponseSchema`

These packages establish the intended pattern for sharing contracts across runtimes without leaking app internals.

## Local Development

### Prerequisites

- Node.js `22` via [.nvmrc](/Users/asifsadat/Desktop/Sadat/Personal/Projects/tryspecta/.nvmrc)
- `pnpm` `10.7.0`
- Docker, if you want local Postgres and Redis

### Install

```bash
pnpm install
```

`pnpm install` also installs the repo Git hooks via `lefthook`.

### Start Everything

```bash
pnpm dev
```

This runs Turbo in parallel mode and starts each app's `dev` script.

If you want infra plus apps in one step:

```bash
pnpm dev:up
```

That script:

- starts Postgres and Redis with Docker Compose when Docker is available
- installs dependencies if `node_modules` is missing
- launches the monorepo dev processes

### Default Local Ports

- Web: `http://localhost:3000`
- API: `http://localhost:3001`
- API health: `http://localhost:3001/health`
- Postgres: `localhost:5432`
- Redis: `localhost:6379`

## Workspace Commands

From the repo root:

```bash
pnpm dev
pnpm verify:env
pnpm verify
pnpm build
pnpm lint
pnpm typecheck
pnpm format
pnpm format:write
```

Useful filtered commands:

```bash
pnpm --filter @repo/web dev
pnpm --filter @repo/web build
pnpm --filter @repo/web lint
pnpm --filter @repo/web typecheck

pnpm --filter @repo/api dev
pnpm --filter @repo/api build
pnpm --filter @repo/api lint
pnpm --filter @repo/api typecheck
pnpm --filter @repo/api test
pnpm --filter @repo/api test:e2e

pnpm --filter @repo/worker dev
pnpm --filter @repo/worker build
pnpm --filter @repo/worker typecheck
```

## Infrastructure

`docker-compose.yml` provisions:

- Postgres 16 on port `5432`
- Redis 7 on port `6379`

Copy [.env.example](/Users/asifsadat/Desktop/Sadat/Personal/Projects/tryspecta/.env.example) to `.env` before running the full local verification flow.

Important env notes:

- `NEXTAUTH_SECRET` is required when NextAuth/Auth.js routes are present in `apps/web`
- for `next build` in `apps/web`, set `NEXTAUTH_SECRET` in `apps/web/.env.local` (or export it in the shell); root `.env` is not auto-read by Next
- `INTERNAL_API_JWT_SECRET` is recommended so web and api do not rely on the shared dev fallback
- `API_BASE_URL` defaults to `http://localhost:3001` when unset
- `DEV_INTERNAL_ME_USER_ID` enables local `/api/me` testing against the seeded user
- `DATABASE_URL` defaults to the local Docker Postgres connection during development
- `R2_ACCOUNT_ID`, `R2_BUCKET_NAME`, `R2_ACCESS_KEY_ID`, and `R2_SECRET_ACCESS_KEY` are required for virtual try-on photo uploads and result storage
- `TRYON_PROVIDER` defaults to `gemini`; set `GEMINI_API_KEY` for Gemini or `FAL_API_KEY` plus `FAL_ENDPOINT_URL` for FAL-backed generation
- `pnpm dev:up` exports root `.env` values to every app process. If you run `apps/api` directly, put API-only values in `apps/api/.env` or export them in that shell.

## Design Direction

The visual direction for the storefront is documented in [DESIGN.md](/Users/asifsadat/Desktop/Sadat/Personal/Projects/tryspecta/DESIGN.md). In short, the UI is aiming for:

- editorial, gallery-like presentation instead of generic ecommerce grids
- warm neutrals and soft depth instead of hard borders
- minimal, premium typography and generous whitespace
- try-on as a product differentiator, not an afterthought

## Product Direction

The MVP spec lays out a broader roadmap that this repo is meant to support:

- catalog and variant browsing
- consent-driven selfie upload
- server-side validation and moderation
- async try-on generation via API + worker separation
- try-on history
- cart and Stripe checkout
- privacy-aware cleanup and observability

That roadmap is aspirational for now. The current implementation is best understood as the monorepo foundation plus an initial branded web experience.

## Verification

For routine checks, run:

```bash
pnpm verify:env
pnpm verify
pnpm lint
pnpm typecheck
pnpm build
```

The repo also installs a hard-blocking `pre-push` hook through `lefthook` that runs `pnpm verify`.
This is intentionally the same validation surface as CI so broken pushes are caught locally first.

For API-specific verification:

```bash
pnpm --filter @repo/api test
pnpm --filter @repo/api test:e2e
```

For manual sanity checks during development:

1. Open `http://localhost:3000`
2. Visit the marketing and auth routes
3. Confirm `http://localhost:3001/health` returns the typed health payload

## Suggested Next Steps

If you are continuing development, the highest-leverage gaps are:

1. Replace boilerplate app READMEs with app-specific documentation.
2. Add a real `.env.example` with documented variables per app.
3. Build the first real API module beyond health.
4. Wire the web app to real contracts rather than placeholder content.
5. Add CI-quality verification coverage for the web app as functionality grows.
