import 'server-only';

import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'guest_id';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const DEFAULT_SECRET = 'dev-guest-cookie-secret-change-me';

function signGuestId(guestId: string): string {
  const secret = process.env.GUEST_COOKIE_SECRET ?? DEFAULT_SECRET;
  return createHmac('sha256', secret).update(guestId).digest('hex');
}

function isValidSignedGuestId(rawValue: string): boolean {
  const parts = rawValue.split('.');
  if (parts.length !== 2) {
    return false;
  }

  const [guestId, signature] = parts;
  if (!guestId || !signature) {
    return false;
  }

  const expected = signGuestId(guestId);
  const providedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(providedBuffer, expectedBuffer);
}

export async function getExistingGuestId(): Promise<string | null> {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(COOKIE_NAME)?.value;

  if (!cookieValue || !isValidSignedGuestId(cookieValue)) {
    return null;
  }

  return cookieValue.split('.')[0] ?? null;
}

export async function getOrSetGuestId(): Promise<string> {
  const cookieStore = await cookies();
  const existingGuestId = await getExistingGuestId();

  if (existingGuestId) {
    return existingGuestId;
  }

  const guestId = randomUUID();
  const signedValue = `${guestId}.${signGuestId(guestId)}`;

  cookieStore.set(COOKIE_NAME, signedValue, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ONE_YEAR_SECONDS
  });

  return guestId;
}
