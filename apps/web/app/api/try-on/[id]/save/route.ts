import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    { error: 'Manual save is no longer required. Results are kept automatically.' },
    { status: 410 },
  );
}
