'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  FileJson,
  Loader2,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import { useEscrow } from '@/components/escrow-provider';
import { Logo } from '@/components/logo';
import { useToast } from '@/components/toast-provider';
import type { AttestationEnvelope } from '@/lib/types';

interface VerifyResult {
  checkedAt: string;
  valid: boolean;
  digestMatches: boolean;
  signatureValid: boolean;
  modeVerified: string;
  details: string;
  escrowId?: string;
}

export default function VerifyProofPage() {
  const { escrows } = useEscrow();
  const { notify } = useToast();

  const [inputText, setInputText] = useState('');
  const [dragging, setDragging] = useState(false);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sampleEscrow = escrows.find((e) => Boolean(e.verification?.attestation));

  const handleLoadSample = () => {
    if (!sampleEscrow?.verification?.attestation) return;
    setInputText(JSON.stringify(sampleEscrow.verification.attestation, null, 2));
    setResult(null);
    setError(null);
    notify({
      tone: 'info',
      title: `Loaded ${sampleEscrow.id} attestation`,
      description: 'Click "Validate Attestation" to verify its digest and signature.',
    });
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      setInputText(text);
      setResult(null);
      setError(null);
    } catch {
      setError('Unable to read the selected file.');
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    const trimmed = inputText.trim();
    if (!trimmed) {
      setError('Paste an attestation JSON envelope, escrow ID (e.g. ESC-2041), or proof hash.');
      return;
    }

    let attestation: AttestationEnvelope | undefined;
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed) as
          | AttestationEnvelope
          | { attestation?: AttestationEnvelope };
        attestation =
          'attestation' in parsed && parsed.attestation
            ? parsed.attestation
            : (parsed as AttestationEnvelope);
      } catch {
        setError('Invalid JSON format. Paste a complete attestation envelope.');
        return;
      }
    } else {
      const found = escrows.find(
        (item) =>
          item.id.toLowerCase() === trimmed.toLowerCase() ||
          item.verification?.proofHash.toLowerCase() === trimmed.toLowerCase(),
      );
      if (!found?.verification?.attestation) {
        setError(
          'No local attestation matched that escrow ID or proof hash. Paste the full JSON envelope to verify externally.',
        );
        return;
      }
      attestation = found.verification.attestation;
    }

    setChecking(true);
    try {
      const res = await fetch('/api/verify/independent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attestation }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Attestation verification failed.');
      }
      const verified = { ...data, escrowId: attestation.escrowId } as VerifyResult;
      setResult(verified);
      notify({
        tone: verified.valid ? 'success' : 'error',
        title: verified.valid ? 'Proof Verified' : 'Verification Failed',
        description: verified.modeVerified,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to verify proof.';
      setError(msg);
      notify({ tone: 'error', title: 'Verification error', description: msg });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16">
      <div className="text-center mb-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 mb-4">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} />
          Independent Cryptography Check
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
          Verify a Proof
        </h1>
        <p className="mt-3 text-sm sm:text-[15px] text-[#94A3B8] max-w-xl mx-auto leading-relaxed">
          Paste a signed Primus zkTLS attestation JSON envelope, drop a proof file, or enter an
          escrow ID / proof hash to independently confirm its integrity.
        </p>
      </div>

      <form onSubmit={handleVerify} className="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`rounded-2xl border border-dashed p-4 transition-colors ${
            dragging
              ? 'border-emerald-400 bg-emerald-500/10'
              : 'border-white/[0.14] bg-[#070B14]/70'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <label htmlFor="proof-paste" className="inline-flex items-center gap-2 text-xs font-medium text-[#CBD5E1]">
              <FileJson className="h-4 w-4 text-emerald-400" strokeWidth={1.85} />
              Attestation JSON, Escrow ID, or Proof Hash
            </label>
            <div className="flex items-center gap-2.5 text-xs">
              {sampleEscrow && (
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2 cursor-pointer"
                >
                  Load {sampleEscrow.id} sample
                </button>
              )}
              <label className="inline-flex items-center gap-1 rounded-full border border-white/[0.12] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-emerald-400/35 cursor-pointer">
                <Upload className="h-3 w-3" strokeWidth={1.85} />
                Upload JSON
                <input
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />
              </label>
            </div>
          </div>
          <textarea
            id="proof-paste"
            rows={9}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={'{\n  "attestationId": "att_...",\n  "proofHash": "0x...",\n  "signature": "0x..."\n}\n\nor paste ESC-2041'}
            className="w-full rounded-xl border border-white/[0.08] bg-[#0B1220] p-3.5 font-mono text-xs leading-relaxed text-[#F8FAFC] placeholder:text-[#475569] focus:border-emerald-400/60 focus:outline-none"
          />
        </div>

        {error && (
          <div className="rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#64748B]">
            Recomputes canonical SHA-256 digest and verifies Primus / HMAC signature server-side.
          </p>
          <button
            type="submit"
            disabled={checking}
            className="inline-flex items-center justify-center gap-2 rounded-full btn-emerald px-6 py-3 text-xs cursor-pointer whitespace-nowrap"
          >
            {checking ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} />
            ) : (
              <ShieldCheck className="h-4 w-4" strokeWidth={2.2} />
            )}
            {checking ? 'Validating...' : 'Validate Attestation'}
          </button>
        </div>
      </form>

      {/* Instant Validation Result Panel */}
      {result && (
        <section
          className={`mt-6 glass-card rounded-3xl p-6 sm:p-8 border ${
            result.valid ? 'border-emerald-400/40' : 'border-red-400/40'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${
                  result.valid
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-red-400/40 bg-red-500/15 text-red-300'
                }`}
              >
                {result.valid ? (
                  <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
                ) : (
                  <XCircle className="h-5 w-5" strokeWidth={2} />
                )}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <Logo size={26} showText={false} />
                  <h2 className="text-lg font-bold text-[#F8FAFC]">
                    {result.valid ? 'Attestation Verified' : 'Attestation Invalid'}
                  </h2>
                </div>
                <p className="text-xs text-[#94A3B8] mt-0.5">{result.modeVerified}</p>
              </div>
            </div>
            {result.escrowId && (
              <Link
                href={`/proof/${result.escrowId}`}
                className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20 transition-colors"
              >
                View {result.escrowId} →
              </Link>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#CBD5E1]">{result.details}</p>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
            <div className="rounded-xl border border-white/[0.08] bg-[#070B14]/70 px-4 py-3 flex items-center justify-between">
              <span className="text-[#94A3B8]">Digest match</span>
              <span className={result.digestMatches ? 'text-emerald-300' : 'text-red-300'}>
                {result.digestMatches ? 'TRUE' : 'FALSE'}
              </span>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#070B14]/70 px-4 py-3 flex items-center justify-between">
              <span className="text-[#94A3B8]">Signature valid</span>
              <span className={result.signatureValid ? 'text-emerald-300' : 'text-red-300'}>
                {result.signatureValid ? 'TRUE' : 'FALSE'}
              </span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
