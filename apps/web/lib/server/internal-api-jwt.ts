import 'server-only';

import { DEV_INTERNAL_API_JWT_SECRET_FALLBACK } from '@repo/types';
import { SignJWT } from 'jose';

const textEncoder = new TextEncoder();

function getInternalApiJwtSecret(): Uint8Array {
  const secret =
    process.env.INTERNAL_API_JWT_SECRET ??
    (process.env.NODE_ENV === 'production'
      ? undefined
      : DEV_INTERNAL_API_JWT_SECRET_FALLBACK);
  if (!secret) {
    throw new Error('INTERNAL_API_JWT_SECRET is not set');
  }
  if (
    !process.env.INTERNAL_API_JWT_SECRET &&
    process.env.NODE_ENV !== 'production'
  ) {
    console.warn(
      '[web] INTERNAL_API_JWT_SECRET is unset; using dev fallback (must match API).',
    );
  }
  return textEncoder.encode(secret);
}

/**
 * Mint a short-lived JWT for server-to-server calls to Nest (e.g. GET /users/me).
 * `sub` is the application user id.
 */
export async function createInternalApiAccessToken(userId: string): Promise<string> {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(getInternalApiJwtSecret());
}
