'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useEscrow } from '@/components/escrow-provider';
import { Logo } from '@/components/logo';
import { StatusLabel } from '@/components/status-badge';
import { useToast } from '@/components/toast-provider';
import { VerificationStepper } from '@/components/verification-stepper';
import {
  getBscTestnetAddressUrl,
  getBscTestnetTxUrl,
  isSafeHttpUrl,
  truncateAddress,
} from '@/lib/contract';
import { DEMO_DELIVERABLE_FIXTURES } from '@/lib/demo-fixtures';

function CopyButton({ value, label }: { value: string; label?: string }) {
  const { notify } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      notify({
        tone: 'success',
        title: label ? `${label} copied` : 'Copied to clipboard',
      });
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      notify({ tone: 'error', title: 'Clipboard unavailable' });
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1 rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-[#CBD5E1] hover:border-emerald-400/35 hover:text-emerald-200 transition-colors cursor-pointer whitespace-nowrap"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-emerald-400" strokeWidth={2.2} />
          Copied
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" strokeWidth={1.8} />
          {label || 'Copy'}
        </>
      )}
    </button>
  );
}

export default function ProofDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { notify } = useToast();
  const {
    hydrated,
    getEscrowById,
    submitDeliverable,
    verifyEscrow,
    runIndependentVerify,
    raiseDispute,
    refundEscrow,
  } = useEscrow();

  const escrow = getEscrowById(id);

  const [verifying, setVerifying] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [checkingIndependent, setCheckingIndependent] = useState(false);
  const [showResubmit, setShowResubmit] = useState(false);
  const [draftUrl, setDraftUrl] = useState('');
  const [showDispute, setShowDispute] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12 space-y-5">
        <div className="h-10 w-64 rounded-xl skeleton-shimmer" />
        <div className="h-32 rounded-2xl skeleton-shimmer" />
        <div className="h-80 rounded-2xl skeleton-shimmer" />
      </div>
    );
  }

  if (!escrow) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 pt-20 text-center">
        <div className="glass-card rounded-3xl p-10">
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Escrow not found</h1>
          <p className="mt-2 text-sm text-[#94A3B8]">
            No local escrow record matches ID <span className="font-mono text-emerald-300">{id}</span>.
          </p>
          <Link
            href="/freelancer"
            className="mt-6 inline-flex items-center gap-2 rounded-full btn-emerald px-5 py-2.5 text-xs"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const handleRunVerification = async () => {
    setVerifying(true);
    setActiveStep(0);
    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev < 3 ? prev + 1 : prev));
    }, 360);

    try {
      const result = await verifyEscrow(escrow.id);
      window.clearInterval(timer);
      setActiveStep(4);
      notify({
        tone: result.predicateMatched ? 'success' : 'warning',
        title: result.predicateMatched
          ? 'Verified & Funds Released'
          : 'Attestation Mismatch',
        description: result.predicateMatched
          ? `${escrow.amountBnb} tBNB settled with proof certificate.`
          : result.reason,
      });
    } catch (err) {
      window.clearInterval(timer);
      notify({
        tone: 'error',
        title: 'Verification failed',
        description: err instanceof Error ? err.message : 'Unable to verify deliverable.',
      });
    } finally {
      window.clearInterval(timer);
      setVerifying(false);
    }
  };

  const handleIndependentVerify = async () => {
    setCheckingIndependent(true);
    try {
      const check = await runIndependentVerify(escrow.id);
      notify({
        tone: check.valid ? 'success' : 'error',
        title: check.valid ? 'Independent check passed' : 'Integrity check failed',
        description: check.modeVerified,
      });
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Check failed',
        description: err instanceof Error ? err.message : 'Independent verification failed.',
      });
    } finally {
      setCheckingIndependent(false);
    }
  };

  const handleResubmit = () => {
    if (!draftUrl.trim() || !isSafeHttpUrl(draftUrl.trim())) {
      notify({
        tone: 'error',
        title: 'Invalid URL',
        description: 'Enter a valid HTTP/HTTPS deliverable URL.',
      });
      return;
    }
    submitDeliverable(escrow.id, draftUrl.trim());
    setShowResubmit(false);
    notify({
      tone: 'success',
      title: 'Deliverable updated',
      description: 'Marked Ready for Verification.',
    });
  };

  const handleDispute = () => {
    raiseDispute(escrow.id, disputeReason);
    setShowDispute(false);
    setDisputeReason('');
    notify({
      tone: 'warning',
      title: 'Dispute recorded',
      description: `${escrow.id} flagged for manual review.`,
    });
  };

  const handleRefund = () => {
    refundEscrow(escrow.id);
    notify({
      tone: 'info',
      title: 'Escrow refunded',
      description: `${escrow.amountBnb} tBNB returned to client.`,
    });
  };

  const proof = escrow.verification;
  const independent = proof?.independentCheck;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-12 space-y-6">
      <Link
        href="/freelancer"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-emerald-300 transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
        Back to Dashboard
      </Link>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/[0.08]">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
            <span className="font-mono text-xs font-medium text-emerald-300">{escrow.id}</span>
            <StatusLabel status={escrow.status} />
            <span className="text-xs text-[#64748B]">
              {escrow.mode === 'live' ? 'BNB Testnet Live' : 'Demo Mode'}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
            {escrow.title}
          </h1>
          <p className="mt-2 text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
            {escrow.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {escrow.status !== 'released' && escrow.status !== 'refunded' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setDraftUrl(escrow.deliverableUrl);
                  setShowResubmit((v) => !v);
                  setShowDispute(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#F8FAFC] hover:border-emerald-400/35 hover:bg-emerald-500/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5 text-emerald-300" strokeWidth={1.85} />
                {escrow.submittedAt ? 'Update Deliverable' : 'Mark Ready'}
              </button>

              <button
                type="button"
                disabled={verifying}
                onClick={handleRunVerification}
                className="inline-flex items-center gap-1.5 rounded-full btn-emerald px-5 py-2 text-xs cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.2} />
                {verifying ? 'Verifying...' : proof ? 'Re-verify Deliverable' : 'Run zkTLS Verification'}
              </button>
            </>
          )}

          {proof && (
            <button
              type="button"
              disabled={checkingIndependent}
              onClick={handleIndependentVerify}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-4 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.9} />
              {checkingIndependent ? 'Checking...' : 'Verify Independently'}
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Agent Verification Stepper */}
      <VerificationStepper
        status={escrow.status}
        isRunning={verifying}
        activeStep={activeStep}
      />

      {/* Inline Resubmit Drawer */}
      {showResubmit && (
        <div className="glass-card rounded-2xl border-emerald-400/25 p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <label htmlFor="resubmit-url" className="text-xs font-medium text-emerald-200 shrink-0">
              Deliverable URL
            </label>
            <input
              id="resubmit-url"
              type="text"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              className="flex-1 rounded-xl border border-white/[0.12] bg-[#070B14] px-3.5 py-2 text-xs font-mono text-[#F8FAFC] focus:border-emerald-400/60 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleResubmit}
              className="rounded-full btn-emerald px-5 py-2 text-xs cursor-pointer whitespace-nowrap"
            >
              Save &amp; Mark Ready
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#94A3B8]">
            <span>Swap fixture:</span>
            {Object.values(DEMO_DELIVERABLE_FIXTURES).map((fixture) => (
              <button
                key={fixture.slug}
                type="button"
                onClick={() => setDraftUrl(`/api/demo-deliverable/${fixture.slug}`)}
                className="rounded-full border border-white/[0.1] px-2.5 py-0.5 hover:border-emerald-400/35 hover:text-emerald-200 cursor-pointer"
              >
                {fixture.slug}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Inline Dispute Drawer */}
      {showDispute && (
        <div className="glass-card rounded-2xl border-amber-400/30 p-5 space-y-3">
          <label htmlFor="dispute-reason" className="block text-xs font-medium text-amber-200">
            Reason for dispute
          </label>
          <textarea
            id="dispute-reason"
            rows={2}
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
            placeholder="Describe why the deliverable predicate or settlement requires review..."
            className="w-full rounded-xl border border-white/[0.12] bg-[#070B14] px-3.5 py-2 text-xs text-[#F8FAFC] focus:border-amber-400/60 focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDispute}
              className="rounded-full bg-amber-500 px-4 py-2 text-xs font-semibold text-[#0B1220] hover:bg-amber-400 cursor-pointer"
            >
              Submit Dispute
            </button>
            <button
              type="button"
              onClick={() => setShowDispute(false)}
              className="rounded-full border border-white/[0.12] px-4 py-2 text-xs text-[#CBD5E1] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Certificate Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Premium Certificate Card */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`glass-card relative overflow-hidden rounded-3xl p-6 sm:p-8 ${
              escrow.status === 'released' ? 'border-emerald-400/35' : ''
            }`}
          >
            {escrow.status === 'released' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-emerald-500/15 blur-[80px]"
              />
            )}

            <div className="relative flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-white/[0.08]">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  <Logo size={18} showText={false} />
                  {escrow.status === 'released'
                    ? 'Milestone Verified'
                    : 'Funds Locked & Verified'}
                </span>
                <p className="mt-3 font-mono text-4xl font-bold tracking-tight text-[#F8FAFC] tabular-nums">
                  {Number(escrow.amountBnb).toFixed(2)}{' '}
                  <span className="text-lg font-medium text-emerald-300">{escrow.tokenSymbol}</span>
                </p>
              </div>
              <StatusLabel status={escrow.status} />
            </div>

            <dl className="relative divide-y divide-white/[0.07] text-xs mt-2">
              <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                <dt className="text-[#94A3B8]">Escrow ID</dt>
                <dd className="sm:col-span-2 flex items-center gap-2 font-mono text-[#F8FAFC]">
                  {escrow.id}
                  <CopyButton value={escrow.id} label="ID" />
                </dd>
              </div>

              <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                <dt className="text-[#94A3B8]">Freelancer</dt>
                <dd className="sm:col-span-2 flex flex-wrap items-center gap-2 font-mono text-[#F8FAFC]">
                  <span>{truncateAddress(escrow.freelancerAddress, 8)}</span>
                  <CopyButton value={escrow.freelancerAddress} label="Address" />
                  {escrow.mode === 'live' && (
                    <a
                      href={getBscTestnetAddressUrl(escrow.freelancerAddress)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-300 hover:underline"
                    >
                      BscScan
                      <ExternalLink className="h-3 w-3" strokeWidth={1.8} />
                    </a>
                  )}
                </dd>
              </div>

              <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                <dt className="text-[#94A3B8]">Client</dt>
                <dd className="sm:col-span-2 flex flex-wrap items-center gap-2 font-mono text-[#CBD5E1]">
                  <span>{truncateAddress(escrow.clientAddress, 8)}</span>
                  <CopyButton value={escrow.clientAddress} label="Address" />
                </dd>
              </div>

              <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                <dt className="text-[#94A3B8]">Deliverable domain</dt>
                <dd className="sm:col-span-2">
                  <span className="inline-flex items-center rounded-full border border-teal-400/25 bg-teal-500/10 px-3 py-0.5 font-mono text-[11px] text-teal-200">
                    {escrow.deliverableDomain}
                  </span>
                </dd>
              </div>

              <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-[#94A3B8]">Verified predicate</dt>
                <dd className="sm:col-span-2">
                  <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.08] px-3.5 py-2.5 font-mono text-emerald-200">
                    {escrow.predicate.label}
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#64748B] font-mono">
                    Path: {escrow.predicate.parsePath} · Rule: {escrow.predicate.type}
                  </p>
                </dd>
              </div>

              {proof && (
                <>
                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <dt className="text-[#94A3B8]">Proof hash</dt>
                    <dd className="sm:col-span-2 flex flex-wrap items-center gap-2 font-mono text-[#F8FAFC]">
                      <span className="break-all text-[11px]">{proof.proofHash}</span>
                      <CopyButton value={proof.proofHash} label="Proof Hash" />
                    </dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <dt className="text-[#94A3B8]">Arbiter verdict</dt>
                    <dd className="sm:col-span-2 space-y-1.5">
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold ${
                          proof.predicateMatched ? 'text-emerald-300' : 'text-red-300'
                        }`}
                      >
                        {proof.predicateMatched ? (
                          <CheckCircle2 className="h-4 w-4" strokeWidth={2} />
                        ) : (
                          <XCircle className="h-4 w-4" strokeWidth={2} />
                        )}
                        {proof.reason}
                      </span>
                      <p className="text-[#94A3B8] leading-relaxed">{proof.arbiterSummary}</p>
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </motion.section>

          {/* Independent Check Result */}
          {independent && (
            <section
              className={`glass-card rounded-2xl p-6 border ${
                independent.valid ? 'border-emerald-400/40' : 'border-red-400/40'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                {independent.valid ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" strokeWidth={2} />
                ) : (
                  <XCircle className="h-4 w-4 text-red-400" strokeWidth={2} />
                )}
                Independent Verification: {independent.valid ? 'Integrity Confirmed' : 'Failed'}
              </div>
              <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">{independent.details}</p>
              <div className="mt-4 flex flex-wrap gap-3 text-[11px] font-mono text-[#CBD5E1]">
                <span>Method: {independent.modeVerified}</span>
                <span>Digest: {independent.digestMatches ? 'MATCH' : 'MISMATCH'}</span>
                <span>Signature: {independent.signatureValid ? 'VALID' : 'INVALID'}</span>
              </div>
            </section>
          )}

          {/* Raw Redacted Envelope */}
          {proof && (
            <section className="glass-card rounded-2xl p-6">
              <div className="flex items-center justify-between gap-4 mb-3">
                <h2 className="text-sm font-semibold text-[#F8FAFC]">Redacted Attestation Envelope</h2>
                <CopyButton value={JSON.stringify(proof.attestation, null, 2)} label="JSON" />
              </div>
              <pre className="overflow-x-auto rounded-xl border border-white/[0.06] bg-[#070B14] p-4 font-mono text-[11px] leading-relaxed text-emerald-200/90">
                {JSON.stringify(proof.attestation, null, 2)}
              </pre>
            </section>
          )}
        </div>

        {/* Right Rail */}
        <aside className="lg:col-span-4 space-y-5">
          <section className="glass-card rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Settlement References</h2>
            <dl className="space-y-4 text-xs">
              <div>
                <dt className="text-[#94A3B8] mb-1">Lock transaction</dt>
                <dd className="font-mono text-[#CBD5E1] break-all text-[11px]">
                  {escrow.lockTxHash}
                </dd>
                {escrow.mode === 'live' && (
                  <a
                    href={getBscTestnetTxUrl(escrow.lockTxHash)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-emerald-300 hover:underline"
                  >
                    View on BscScan Testnet
                    <ExternalLink className="h-3 w-3" strokeWidth={1.8} />
                  </a>
                )}
              </div>
              {escrow.settlementTxHash && (
                <div className="pt-3 border-t border-white/[0.08]">
                  <dt className="text-[#94A3B8] mb-1">
                    {escrow.status === 'refunded' ? 'Refund transaction' : 'Release transaction'}
                  </dt>
                  <dd className="font-mono text-emerald-300 break-all text-[11px]">
                    {escrow.settlementTxHash}
                  </dd>
                </div>
              )}
              {escrow.disputeReason && (
                <div className="pt-3 border-t border-white/[0.08]">
                  <dt className="text-amber-300 font-medium mb-1">Dispute note</dt>
                  <dd className="text-[#CBD5E1]">{escrow.disputeReason}</dd>
                </div>
              )}
            </dl>
          </section>

          {escrow.status !== 'released' && escrow.status !== 'refunded' && (
            <section className="glass-card rounded-2xl p-6 space-y-3">
              <h2 className="text-sm font-semibold text-[#F8FAFC]">Dispute &amp; Refund Controls</h2>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Escalate unverified milestones or return locked testnet funds to the client.
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowDispute((v) => !v);
                    setShowResubmit(false);
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/20 transition-colors cursor-pointer"
                >
                  <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.9} />
                  Raise Dispute
                </button>
                <button
                  type="button"
                  onClick={handleRefund}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/[0.08] transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.9} />
                  Refund Client
                </button>
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
