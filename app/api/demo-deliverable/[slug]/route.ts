import { NextRequest, NextResponse } from 'next/server';
import { DEMO_DELIVERABLE_FIXTURES } from '@/lib/demo-fixtures';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const fixture = DEMO_DELIVERABLE_FIXTURES[slug];

  if (!fixture) {
    return NextResponse.json({ error: 'Demo deliverable fixture not found.' }, { status: 404 });
  }

  if (fixture.contentType === 'text/plain') {
    return new NextResponse(String(fixture.body), {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  return NextResponse.json(fixture.body, { status: 200 });
}
