import { NextResponse } from 'next/server';
import { listSavedTryOnsForCurrentRequest } from '@/features/try-on/server/try-on-api';
import { ApiRequestError } from '@/lib/server/api-client';

export async function GET() {
  try {
    const response = await listSavedTryOnsForCurrentRequest();
    return NextResponse.json(response);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (error instanceof ApiRequestError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }

    const message = error instanceof Error ? error.message : 'Failed to load saved try-ons';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
