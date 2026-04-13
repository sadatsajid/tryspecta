import 'server-only';

import type { MeResponse } from '@repo/types';
import { MeResponseSchema } from '@repo/validators';

import { apiRequest } from '@/lib/server/api-client';
import { createInternalApiAccessToken } from '@/lib/server/internal-api-jwt';

/**
 * Loads the current user profile from Nest using a bearer token.
 */
async function fetchMe(accessToken: string): Promise<MeResponse> {
  const response = await apiRequest('/users/me', {
    accessToken,
    cache: 'no-store',
  });
  const json: unknown = await response.json();
  return MeResponseSchema.parse(json);
}

/**
 * Resolves the logged-in user for the current request.
 *
 * When Auth.js (or another session layer) is wired, derive `userId` from the session,
 * mint a token with {@link createInternalApiAccessToken}, and call {@link fetchMe}.
 *
 * In non-production, optional `DEV_INTERNAL_ME_USER_ID` (see `.env.example`) enables
 * local testing against the seeded dev user without a full login flow.
 */
export async function getMeForCurrentRequest(): Promise<MeResponse | null> {
  const devUserId =
    process.env.NODE_ENV !== 'production'
      ? process.env.DEV_INTERNAL_ME_USER_ID
      : undefined;

  if (devUserId) {
    const token = await createInternalApiAccessToken(devUserId);
    return fetchMe(token);
  }

  return null;
}
