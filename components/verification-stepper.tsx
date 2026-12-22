'use client';

import { motion } from 'motion/react';
import {
  CheckCircle2,
  Cpu,
  Globe,
  Link2,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { EscrowStatus } from '@/lib/types';

interface StepItem {
  key: string;
  label: string;
  sub: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const STEPS: StepItem[] = [
  { key: 'validate', label: 'Validate URL', sub: 'SSRF & host check', Icon: Link2 },
  { key: 'fetch', label: 'Fetch Deliverable', sub: 'TLS read', Icon: Globe },
  { key: 'attest', label: 'zkTLS Attestation', sub: 'Primus proof', Icon: ShieldCheck },
  { key: 'evaluate', label: 'Evaluate Predicate', sub: 'AI / JSONPath', Icon: Cpu },
  { key: 'settle', label: 'Release / Refund', sub: 'On-chain settle', Icon: Lock },
];

export function VerificationStepper({
  status,
  isRunning,
  activeStep,
}: {
  status: EscrowStatus;
  isRunning: boolean;
  activeStep: number;
}) {
  const isCompletedSuccess = status === 'released';
  const isMismatch = status === 'mismatch';
  const isRefunded = status === 'refunded';

  let completedCount = 0;
  let failedIndex = -1;

  if (isRunning) {
    completedCount = activeStep;
  } else if (isCompletedSuccess) {
    completedCount = 5;
  } else if (isMismatch) {
    completedCount = 3;
    failedIndex = 3;
  } else if (isRefunded) {
    completedCount = 5;
  } else if (status === 'ready_for_verification') {
    completedCount = 1;
  } else {
    completedCount = 0;
  }

  const progressPct = Math.min(100, Math.max(0, (completedCount / (STEPS.length - 1)) * 100));

  return (
    <div className="glass-card rounded-2xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <div>
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Agent Verification Pipeline</h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            {isRunning
              ? 'Executing automated zkTLS verification and predicate evaluation...'
              : isCompletedSuccess
                ? 'All five steps passed and settlement proof was recorded.'
                : isMismatch
                  ? 'Attestation succeeded, but milestone predicate did not match.'
                  : 'Ready to execute automated verification across five cryptographic stages.'}
          </p>
        </div>
        {isCompletedSuccess && (
          <motion.span
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300"
          >
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
            Funds Released
          </motion.span>
        )}
      </div>

      {/* Horizontal Stepper (scrollable on narrow mobile) */}
      <div className="overflow-x-auto pb-2">
        <div className="relative min-w-[600px]">
          {/* Base line */}
          <div className="absolute left-6 right-6 top-5 h-[2px] rounded-full bg-white/[0.08]" />
          {/* Animated progress line */}
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `calc(${isCompletedSuccess ? 100 : Math.min(100, (completedCount / STEPS.length) * 100)}% - 24px)` }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute left-6 top-5 h-[2px] rounded-full ${
              failedIndex !== -1
                ? 'bg-gradient-to-r from-emerald-500 via-teal-400 to-red-400'
                : 'bg-gradient-to-r from-emerald-500 to-teal-400'
            }`}
            style={{ maxWidth: 'calc(100% - 48px)' }}
          />
          <div className="sr-only">{Math.round(progressPct)}%</div>

          <div className="relative grid grid-cols-5 gap-3">
            {STEPS.map((step, index) => {
              const Icon = step.Icon;
              const isFailed = index === failedIndex;
              const isCurrent = isRunning && index === activeStep;
              const isDone =
                !isFailed &&
                ((isRunning && index < activeStep) ||
                  (!isRunning && isCompletedSuccess) ||
                  (!isRunning && isRefunded) ||
                  (!isRunning && index < completedCount));

              return (
                <div key={step.key} className="flex flex-col items-center text-center gap-2.5">
                  <div
                    className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-200 ${
                      isFailed
                        ? 'border-red-400/50 bg-red-500/15 text-red-300'
                        : isDone
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300 shadow-[0_0_20px_-6px_rgba(16,185,129,0.75)]'
                          : isCurrent
                            ? 'emerald-ring-pulse border-teal-400 bg-teal-500/20 text-teal-200'
                            : 'border-white/[0.12] bg-[#0F172A] text-[#64748B]'
                    }`}
                  >
                    {isFailed ? (
                      <XCircle className="h-4 w-4" strokeWidth={2} />
                    ) : isDone ? (
                      <CheckCircle2 className="h-4 w-4" strokeWidth={2} />
                    ) : (
                      <Icon className="h-4 w-4" strokeWidth={1.85} />
                    )}
                  </div>
                  <div>
                    <p
                      className={`text-xs font-medium ${
                        isFailed
                          ? 'text-red-300'
                          : isDone || isCurrent
                            ? 'text-[#F8FAFC]'
                            : 'text-[#94A3B8]'
                      }`}
                    >
                      {step.label}
                    </p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">{step.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Skeleton loader strip while running */}
      {isRunning && (
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-white/[0.08] pt-4">
          <div className="h-9 rounded-xl skeleton-shimmer" />
          <div className="h-9 rounded-xl skeleton-shimmer" />
          <div className="h-9 rounded-xl skeleton-shimmer" />
        </div>
      )}
    </div>
  );
}
