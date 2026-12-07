import type { TryOnErrorResponse } from '@repo/types';
import { TryOnErrorCodeSchema } from '@repo/validators';
import { NextRequest, NextResponse } from 'next/server';
import { initiateTryOnForCurrentRequest } from '@/features/try-on/server/try-on-api';
import { ApiRequestError } from '@/lib/server/api-client';

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as unknown;
    const response = await initiateTryOnForCurrentRequest(payload as never);
    return NextResponse.json(response, {
      status: response.status === 'pending' ? 202 : 200,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (error instanceof ApiRequestError) {
      const body: TryOnErrorResponse = { error: error.message };
      const code = TryOnErrorCodeSchema.safeParse(error.code);
      if (code.success) {
        body.code = code.data;
      }
      return NextResponse.json(body, { status: error.status });
    }

    const message = error instanceof Error ? error.message : 'Failed to initiate try-on';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
