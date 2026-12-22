import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { runEscrowVerification } from '@/lib/primus-verifier';

const VerifyRequestSchema = z.object({
  escrowId: z.string().min(1).max(64),
  deliverableUrl: z.string().min(1).max(1024),
  freelancerAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  predicate: z.object({
    type: z.enum(['json_equals', 'json_gte', 'json_contains', 'text_contains', 'ai_criteria']),
    label: z.string().min(1).max(240),
    parsePath: z.string().min(1).max(120).default('$'),
    parseType: z.enum(['json', 'text']),
    expectedValue: z.string().max(240).default(''),
    hideRawResponse: z.boolean().default(true),
  }),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = VerifyRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Verification request validation failed.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const result = await runEscrowVerification(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to verify deliverable at this URL.';
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
