import type { TryOnErrorResponse } from '@repo/types';
import { TryOnErrorCodeSchema } from '@repo/validators';
import { NextRequest, NextResponse } from 'next/server';
import {
  createTryOnSourceImageForCurrentRequest,
  listTryOnSourceImagesForCurrentRequest,
} from '@/features/try-on/server/try-on-api';
import { ApiRequestError } from '@/lib/server/api-client';

export async function GET() {
  try {
    const response = await listTryOnSourceImagesForCurrentRequest();
    return NextResponse.json(response);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (error instanceof ApiRequestError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }

    const message = error instanceof Error ? error.message : 'Failed to load saved photos';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as unknown;
    const response = await createTryOnSourceImageForCurrentRequest(payload as never);
    return NextResponse.json(response, { status: 201 });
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

    const message = error instanceof Error ? error.message : 'Failed to save photo';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
