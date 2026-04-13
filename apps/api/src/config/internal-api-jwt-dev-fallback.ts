/**
 * Dev-only JWT signing secret when `INTERNAL_API_JWT_SECRET` is unset (non-production).
 * Must match `DEV_INTERNAL_API_JWT_SECRET_FALLBACK` in `@repo/types` (Next.js mints with that package).
 */
export const DEV_INTERNAL_API_JWT_SECRET_FALLBACK =
  'dev-local-only-tryspecta-internal-api-jwt-do-not-use-in-prod' as const;
