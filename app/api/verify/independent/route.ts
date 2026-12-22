import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyAttestationEnvelope } from '@/lib/primus-verifier';
import type { AttestationEnvelope } from '@/lib/types';

const IndependentVerifySchema = z.object({
  attestation: z.object({
    attestationId: z.string().min(1),
    protocol: z.enum(['primus-zktls-core-sdk', 'primus-zktls-simulated-envelope']),
    mode: z.enum(['primus-live', 'cryptographic-simulation']),
    escrowId: z.string().min(1),
    deliverableDomain: z.string().min(1),
    redactedPath: z.string().min(1),
    parsePath: z.string().min(1),
    parseType: z.enum(['json', 'text']),
    predicateLabel: z.string().min(1),
    predicateMatched: z.boolean(),
    observedSummary: z.string(),
    timestamp: z.string().min(1),
    responseDigest: z.string().min(1),
    proofHash: z.string().min(1),
    signature: z.string().min(1),
    sdkVerificationValid: z.boolean(),
    signedAttestation: z.record(z.string(), z.unknown()).optional(),
  }),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = IndependentVerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid attestation envelope payload.' },
      { status: 400 },
    );
  }

  const check = verifyAttestationEnvelope(parsed.data.attestation as AttestationEnvelope);
  return NextResponse.json(
    {
      checkedAt: new Date().toISOString(),
      ...check,
    },
    { status: 200 },
  );
}
