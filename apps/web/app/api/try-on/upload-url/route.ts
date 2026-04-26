import { NextRequest, NextResponse } from 'next/server';
import { createTryOnUploadUrlForCurrentRequest } from '@/features/try-on/server/try-on-api';
import { ApiRequestError } from '@/lib/server/api-client';

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as unknown;
    const response = await createTryOnUploadUrlForCurrentRequest(
      payload as never,
    );

    return NextResponse.json(response);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (error instanceof ApiRequestError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }

    const message = error instanceof Error ? error.message : 'Failed to create upload URL';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
