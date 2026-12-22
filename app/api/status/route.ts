import { NextResponse } from 'next/server';

export async function GET() {
  const primusConfigured = Boolean(
    process.env.PRIMUS_APP_ID?.trim() && process.env.PRIMUS_APP_SECRET?.trim(),
  );
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const contractConfigured = Boolean(process.env.NEXT_PUBLIC_ESCROW_CONTRACT_ADDRESS?.trim());

  return NextResponse.json({
    mockPrimus: !primusConfigured,
    mockEscrow: !contractConfigured,
    geminiConfigured,
  });
}
