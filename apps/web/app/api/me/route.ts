import { NextResponse } from 'next/server';

import { getMeForCurrentRequest } from '@/features/auth/server/me-api';

/**
 * BFF: returns the authenticated user from the API, or 401.
 * The browser calls this route; Next.js server calls Nest with an internal JWT.
 */
export async function GET() {
  try {
    const me = await getMeForCurrentRequest();
    if (!me) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json(me);
  } catch (error) {
    console.error('[api/me]', error);
    return NextResponse.json(
      { error: 'Failed to load profile' },
      { status: 502 },
    );
  }
}
