import { NextResponse } from 'next/server';
import { setDefaultTryOnSourceImageForCurrentRequest } from '@/features/try-on/server/try-on-api';
import { ApiRequestError } from '@/lib/server/api-client';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const response = await setDefaultTryOnSourceImageForCurrentRequest(id);
    return NextResponse.json(response);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (error instanceof ApiRequestError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }

    const message = error instanceof Error ? error.message : 'Failed to set default photo';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
