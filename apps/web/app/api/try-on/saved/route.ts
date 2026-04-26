import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json(
    { error: 'Saved try-on history moved to /api/try-on/results.' },
    { status: 410 },
  );
}
