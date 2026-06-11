# TrySpecta

TrySpecta is a PNPM + Turbo monorepo for a glasses-first ecommerce experience with virtual try-on as the core product bet.

The repository is organized around runtime boundaries:

- `apps/web` owns the browser-facing storefront, auth flows, and the BFF layer in front of the API
- `apps/api` owns HTTP API behavior and backend orchestration
- `apps/worker` owns async/background processing
- `packages/types` owns shared TypeScript contracts
- `packages/validators` owns shared runtime validation

The product direction is described in [smart-eyewear-tryon-mvp-spec.md](smart-eyewear-tryon-mvp-spec.md). Most of the Phase 1 scope is implemented; this README distinguishes what runs today from what is still pending.

## Current Status

Implemented today:

- Catalog browsing and product detail pages backed by real product data (Prisma/Postgres)
- Auth.js (NextAuth) session-backed signup, email verification, login, and password reset; try-on routes are enforced as logged-in only
- The full try-on pipeline: consent capture, upload-URL creation, server-side validation, generation through a provider abstraction (Gemini or FAL), and result polling
- Private Cloudflare R2 storage for raw uploads, reusable source photos, thumbnails, and generated results
- Reusable try-on photo memory with per-user deduplication by content hash
- Cached result reuse keyed on user + source photo + product + asset version + provider + prompt version
- Try-on history showing saved source photos and generated results
- Product assets with QA status; try-on is enabled only for variants with approved assets
- Cart, promo codes, checkout, order history, and Stripe integration
- Shared product, try-on, and health contracts in `packages/types` with matching Zod schemas in `packages/validators`

In progress / pending operationalization:

- Try-on job execution currently runs inside the API service after job creation; `apps/worker` is scaffolded and ready to take over async execution
- Webhook-first provider completion with worker-driven polling fallback is the target architecture, not current runtime behavior
- Retention and cleanup jobs are specified but not yet wired into the worker runtime
- Structured observability and production-grade metrics are partial

Planned:

- Internal asset annotation tool for marking frame anchors and dimensions
- Automated cleanup and user-deletion tooling

## Tech Stack

- Monorepo: Turbo + PNPM workspaces
- Web: Next.js 16, React 19, TypeScript, CSS Modules, Auth.js (NextAuth)
- API: NestJS 11, TypeScript, Prisma, Swagger, Jest
- Worker: TypeScript + `tsx`
- Data: Postgres 16 (Prisma ORM), Redis 7
- Storage: Cloudflare R2 (private buckets)
- Try-on generation: provider abstraction with Gemini and FAL backends
- Payments: Stripe
- Shared validation: Zod

## Repository Layout

```txt
.
├── apps/
│   ├── api/        NestJS API (domain modules + integrations)
│   ├── web/        Next.js storefront, auth, and BFF routes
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

- The browser never calls the NestJS API directly; `apps/web` BFF routes mint an internal JWT and proxy to the API.
- Apps may depend on shared packages.
- Packages must never depend on apps.
- Shared packages should contain stable contracts only, not app-specific business logic.
- Validation belongs at runtime boundaries, not just in the UI.
- All user images are private; try-on generation is always async.

The canonical repo-wide rules live in [AGENTS.md](AGENTS.md), with app-specific guidance in [apps/web/AGENTS.md](apps/web/AGENTS.md) and [apps/api/AGENTS.md](apps/api/AGENTS.md).

## App Overview

### `apps/web`

The storefront and the user-facing half of the product:

- Marketing pages (home, about, brands, glass categories)
- Product list and product detail pages with variant data and try-on CTA
- The try-on flow: dedicated try-on pages per product, source photo management, and a history page for saved photos and generated results
- Cart, checkout (with success page), and order history
- Full auth flows: signup with email verification, login, forgot/reset password, profile and settings
- BFF routes under `app/api/*` (NextAuth, `me`, and the `try-on/*` surface) that proxy to the NestJS API with an internal JWT

Implementation notes:

- Uses the App Router under `apps/web/app`
- Defaults to Server Components and keeps client usage local to interactive components
- Uses the local `@/*` path alias, `Manrope` through `next/font`, and has React Compiler enabled

### `apps/api`

A NestJS service organized into domain modules and integrations:

- Domain modules: `auth`, `users`, `catalog`, `product-assets`, `try-on`, `cart`, `checkout`, `orders`
- Integrations: `storage` (R2), `generation` (the `ITryOnGenerationService` provider abstraction), `stripe`, and `email`
- Prisma schema covering users and auth challenges, products/images/properties, carts, promo codes, checkout sessions, orders, product assets, and the try-on family (`TryOnJob`, `TryOnSourceImage`, `TryOnResult`, `SavedTryOn`)
- Swagger setup for API documentation
- Tests with Jest and Supertest

### `apps/worker`

The worker currently contains a minimal startup entrypoint:

- `src/index.ts` logs readiness
- TypeScript build and watch scripts are configured

It is the designated home for async try-on execution, webhook/polling completion, and scheduled retention/cleanup jobs as those paths migrate out of the API service.

### Shared Packages

`packages/types` exports the shared contracts used across web and api, including product listing/detail types, try-on request/response types, and `HealthResponse`. `packages/validators` exports the matching Zod schemas so the same shapes are validated at runtime boundaries.

## Local Development

### Prerequisites

- Node.js `22` via [.nvmrc](.nvmrc)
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

Copy [.env.example](.env.example) to `.env` before running the full local verification flow.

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

The visual direction for the storefront is documented in [DESIGN.md](DESIGN.md). In short, the UI is aiming for:

- editorial, gallery-like presentation instead of generic ecommerce grids
- warm neutrals and soft depth instead of hard borders
- minimal, premium typography and generous whitespace
- try-on as a product differentiator, not an afterthought

## Product Direction

Against the MVP spec, the delivered surface now covers catalog and variant browsing, consent-driven selfie upload, server-side validation, provider-abstracted try-on generation, try-on history, and cart plus Stripe checkout.

The remaining roadmap:

- migrate async try-on execution from the API service into `apps/worker`
- webhook-first provider completion with delayed polling fallback
- privacy-aware retention and cleanup jobs
- the internal asset annotation tool
- deeper observability and production metrics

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

1. Open `http://localhost:3000` and browse the catalog to a product detail page
2. Sign up, verify, and log in, then run a try-on from a product page and check it appears in history
3. Add to cart and complete a test checkout
4. Confirm `http://localhost:3001/health` returns the typed health payload

## Suggested Next Steps

If you are continuing development, the highest-leverage gaps are:

1. Move try-on job execution out of the API process into `apps/worker`.
2. Implement webhook-first provider completion with polling fallback.
3. Wire retention and cleanup jobs into the worker runtime.
4. Build the internal asset annotation tool for frame anchors and dimensions.
5. Expand structured observability and production metrics.
