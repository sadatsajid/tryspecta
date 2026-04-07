# Smart Eyewear Try-On MVP Package

## 1. PRD / BRD

### Document Title
Smart Eyewear Ecommerce with Virtual Try-On, Phase 1

### Objective
Launch a glasses-focused ecommerce MVP where users can upload a selfie, receive a believable virtual try-on result, and convert to purchase.

### Business Goal
Reduce purchase hesitation for eyewear and validate whether virtual try-on improves add-to-cart and checkout conversion.

### Users
- Shopper browsing glasses online
- Returning shopper comparing prior try-ons
- Internal operator onboarding and approving try-on-ready variants

### Problem
Static product photos do not help users confidently judge how glasses will look on their own face.

### Solution
Provide an async virtual try-on flow with strict validation, render-ready product assets, private image handling, and direct purchase handoff.

### Phase 1 Scope
- Glasses only
- Catalog and PDP
- Variant selection
- Selfie upload
- Consent capture
- Client-side pre-validation
- Server-side moderation and face-count validation
- Async try-on generation via external provider
- Try-on history
- Cart and Stripe checkout
- Internal asset annotation tool
- Logging, retention, cleanup

### Out of Scope
- AR / webcam try-on
- Clothing
- Mobile apps
- Marketplace multi-tenancy
- Social sharing
- Recommendation engine
- Fully automated merchant asset prep

### Success Metrics
- Try-on initiation rate
- Validation pass rate
- Try-on completion rate
- Median time to result
- Try-on to add-to-cart rate
- Try-on to purchase rate
- Render success by SKU
- Provider error rate

### Constraints
- Browser never calls NestJS directly
- Auth.js owns auth
- API and worker are separate services
- All user images are private
- Generation is always async
- Only approved assets are try-on enabled

### Release Criteria
- 10+ approved eyewear variants live
- End-to-end try-on flow works on real samples
- Provider quality is accepted after evaluation gate
- Checkout succeeds in production
- Logging and retention jobs are active

## 2. Jira / Linear Backlog

### Epic A: Repository and Infrastructure

**Story A1**  
As a developer, I want a monorepo with shared tooling so that FE and BE can evolve together safely.

Acceptance:
- `apps/web`, `apps/api`, `apps/worker`, `packages/types`, `packages/validators` exist
- `pnpm dev` runs core services
- CI runs lint and build

**Story A2**  
As a developer, I want baseline infra configured so that the team can deploy continuously.

Acceptance:
- Vercel, Railway, Postgres, Redis, R2 are connected
- Env templates exist
- Deploy pipeline works on `main`

### Epic B: Catalog and Product Data

**Story B1**  
As a shopper, I want to browse eyewear products so that I can discover styles.

Acceptance:
- Product list page loads with image, title, price, try-on eligibility

**Story B2**  
As a shopper, I want a product detail page so that I can inspect variants and decide whether to try on.

Acceptance:
- PDP shows gallery, description, variants, stock, try-on CTA if eligible

**Story B3**  
As an operator, I want product variants and assets stored correctly so that try-on readiness can be controlled.

Acceptance:
- Variant asset schema includes overlay URL, source URL, anchors, dimensions, QA status

### Epic C: Asset Annotation

**Story C1**  
As an internal operator, I want to annotate frame anchors visually so that a variant becomes render-ready.

Acceptance:
- Internal page displays asset on canvas
- Left and right anchors can be placed
- Frame width and bridge width can be entered
- Save updates the asset record

**Story C2**  
As the system, I want only approved assets to enable try-on so that customers do not see broken results.

Acceptance:
- `try_on_enabled` is derived from approved asset status only

### Epic D: Try-On Upload and Validation

**Story D1**  
As a shopper, I want to consent before upload so that I understand how my image is used.

Acceptance:
- Consent step is mandatory
- Consent timestamp and version are stored

**Story D2**  
As a shopper, I want fast upload feedback so that I do not wait on obviously bad photos.

Acceptance:
- Client checks file type, dimensions, face count, and compression

**Story D3**  
As the business, I want server-side validation so that unsafe or invalid uploads are blocked reliably.

Acceptance:
- Server validates size, format, dimensions, moderation, and single-face count
- Rejected uploads return clear reason codes

### Epic E: Try-On Processing

**Story E1**  
As a shopper, I want my try-on request queued asynchronously so that the app stays responsive.

Acceptance:
- Initiation returns `202` with request ID
- Job is persisted and queued

**Story E2**  
As the system, I want provider submission abstracted so that providers can be swapped later.

Acceptance:
- Provider is accessed through `ITryOnGenerationService`

**Story E3**  
As the system, I want webhook-first completion with delayed polling fallback so that jobs complete reliably.

Acceptance:
- Webhook path is verified and idempotent
- Delayed polling fallback exists and stops after max attempts

**Story E4**  
As a shopper, I want to see a believable try-on result so that I can judge the frame.

Acceptance:
- Result is stored privately in R2
- Signed URL is returned only on successful completion

### Epic F: Try-On Frontend

**Story F1**  
As a shopper, I want a clear multi-step try-on flow so that I know what is happening.

Acceptance:
- States include consent, upload, validating, generating, done, failed

**Story F2**  
As a shopper, I want clear rejection messages and retry paths so that failure is understandable.

Acceptance:
- Validation and generation failures map to actionable UI states

### Epic G: Auth and Account

**Story G1**  
As a shopper, I want to sign in with email or Google so that I can save history and buy.

Acceptance:
- Auth.js supports credentials and Google

**Story G2**  
As a guest, I want to try products without account creation so that I can test the feature frictionlessly.

Acceptance:
- Guest ID cookie exists
- Guest try-ons can be initiated

**Story G3**  
As a new registered user, I want my guest try-ons attached to my account so that I do not lose history.

Acceptance:
- Migration is idempotent

### Epic H: Try-On History

**Story H1**  
As a logged-in shopper, I want to see my previous try-ons so that I can compare and return later.

Acceptance:
- History page lists successful try-ons with product linkage

### Epic I: Cart and Checkout

**Story I1**  
As a shopper, I want to add a tried-on product to cart so that I can buy immediately.

Acceptance:
- Add-to-cart works from PDP and result screen

**Story I2**  
As a shopper, I want secure payment so that I can complete checkout confidently.

Acceptance:
- Stripe payment succeeds
- Order is created exactly once

### Epic J: Observability and Retention

**Story J1**  
As the business, I want structured logs and metrics so that try-on failures can be diagnosed.

Acceptance:
- Logs cover initiation, validation, queue, provider, completion, failure

**Story J2**  
As the business, I want automated image cleanup so that privacy and storage costs are controlled.

Acceptance:
- Raw photos deleted after 48h
- Results deleted after 30d
- Guest cleanup runs after 24h if not converted

## 3. Technical Implementation Spec

### Repo Layout
- `apps/web`: Next.js storefront, internal tools, Auth.js, route handlers, server actions
- `apps/api`: NestJS HTTP API, validation, catalog, orders, webhooks
- `apps/worker`: BullMQ worker for provider submission and delayed completion checks
- `packages/types`: shared interfaces and API payload types
- `packages/validators`: Zod schemas
- `infra`: deployment config, env docs, scripts

### Request Pattern
- Browser -> Next.js only
- Next.js server -> NestJS with short-lived internal JWT
- NestJS trusts only internal tokens or public webhook routes

### Core Modules

**Web**
- Catalog pages
- PDP
- Try-on modal/flow
- Account pages
- Internal asset annotation page
- Cart and checkout

**API**
- CatalogModule
- AssetModule
- TryOnModule
- ValidationModule
- OrdersModule
- WebhookModule
- InternalAuthModule

**Worker**
- Submit provider jobs
- Schedule delayed checks
- Mark failures after max retries
- Emit structured logs

### Core Tables
- `users`
- `products`
- `product_variants`
- `product_images`
- `product_variant_assets`
- `try_on_jobs`
- `orders`
- `order_items`

### Key Endpoints
- `GET /products`
- `GET /products/:slug`
- `PATCH /internal/assets/:variantId`
- `POST /try-on/initiate`
- `GET /try-on/jobs/:id`
- `POST /webhooks/try-on-result`
- `POST /checkout/intent`
- `POST /webhooks/stripe`
- `GET /try-on/history`

### Try-On Flow
1. User opens try-on flow and consents
2. Client validates and compresses image
3. Next.js route handler forwards to NestJS
4. NestJS enforces rate limit and parser size limit
5. NestJS validates file bytes, dimensions, moderation, and face count
6. If valid, create `try_on_job` with idempotency key
7. Enqueue provider submission job
8. Worker submits to provider and stores `external_job_id`
9. Webhook or delayed retry completes job
10. Result is copied to R2 and status becomes `done`
11. Frontend polls until result is available

### Idempotency Rules
- Try-on initiation keyed by `X-Idempotency-Key`
- Provider completion keyed by `external_job_id`
- Stripe keyed by `stripe_event_id`
- Guest migration is repeat-safe by query design

### Security Rules
- No public raw asset URLs
- Signed URLs only
- Internal annotation routes protected
- Public webhooks signature-verified
- Consent required server-side
- Rate limit on upload endpoint
- Parser-enforced 4.5MB max
- Magic-byte file validation required

### Observability
Log these events:
- `try_on.initiated`
- `try_on.validation_failed`
- `try_on.queued`
- `try_on.provider_submitted`
- `try_on.completed`
- `try_on.failed`
- `try_on.queue_wait_ms`
- `try_on.provider_latency_ms`
- `render_success_by_sku`

## 4. Operations Runbook

### Asset Onboarding
1. Create product and variants
2. Upload product images
3. Upload or prepare overlay image
4. Open internal annotation page
5. Place anchors
6. Enter frame measurements
7. Mark asset approved
8. Confirm try-on CTA is enabled

### Provider Gate
1. Run 20+ sample try-ons
2. Score alignment, realism, identity preservation, latency, failure rate
3. Verify webhook capability and retry semantics
4. Decide go/no-go before deeper product work

### Failure Handling
- Validation failures return user-safe messages
- Provider failures log reason code
- Low-performing SKUs are identified via `render_success_by_sku`
- Failed assets are downgraded by setting QA status away from approved if needed

### Retention Jobs
- Delete raw uploads after 48h
- Delete guest uploads after 24h if unclaimed
- Delete results after 30d
- Run user-deletion cleanup asynchronously

### Manual Support Playbook
- If user reports bad try-on, inspect job record
- Check validation result, provider latency, SKU success history
- If SKU is consistently poor, pause try-on on that variant
- If provider instability rises, switch completion path to delayed polling-first

## 5. Recommended Milestone Plan

- `M0`: repo, infra, CI
- `M1`: catalog, asset schema, annotation tool
- `M2`: backend try-on pipeline, validation, provider gate checks
- `M3`: frontend try-on flow, provider quality gate
- `M4`: auth and account
- `M5`: history
- `M6`: cart and checkout
- `M7`: observability, retention, polish
