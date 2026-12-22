'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Loader2, Lock, ShieldCheck, Wallet } from 'lucide-react';
import { useEscrow } from '@/components/escrow-provider';
import { useToast } from '@/components/toast-provider';
import {
  extractDomainAndRedactedPath,
  isSafeHttpUrl,
  isValidEvmAddress,
  truncateAddress,
} from '@/lib/contract';
import { DEMO_FREELANCER_ADDRESS } from '@/lib/seed-data';
import type { PredicateType } from '@/lib/types';

interface MilestonePreset {
  id: string;
  label: string;
  title: string;
  description: string;
  deliverableUrl: string;
  predicateType: PredicateType;
  parsePath: string;
  parseType: 'json' | 'text';
  expectedValue: string;
  predicateLabel: string;
}

const PRESETS: MilestonePreset[] = [
  {
    id: 'gh-merged',
    label: 'PR state === merged',
    title: 'Protocol Indexer Milestone PR',
    description: 'Deliver the staking indexer pull request merged into main with passing CI checks.',
    deliverableUrl: '/api/demo-deliverable/github-pr-merged',
    predicateType: 'json_equals',
    parsePath: '$.state',
    parseType: 'json',
    expectedValue: 'merged',
    predicateLabel: 'PR state === merged',
  },
  {
    id: 'gh-commits',
    label: 'commit count >= 3',
    title: 'Smart Contract Refactor Sprint',
    description: 'Complete refactor with at least 3 verified commits attached to the pull request.',
    deliverableUrl: '/api/demo-deliverable/github-pr-merged',
    predicateType: 'json_gte',
    parsePath: '$.commits',
    parseType: 'json',
    expectedValue: '3',
    predicateLabel: 'commit count >= 3',
  },
  {
    id: 'figma-final',
    label: "Figma frame 'Final'",
    title: 'Onboarding UI Handoff',
    description: 'Deliver the complete design file containing a top-level frame labeled Final.',
    deliverableUrl: '/api/demo-deliverable/figma-design-handoff',
    predicateType: 'json_contains',
    parsePath: '$.frames',
    parseType: 'json',
    expectedValue: 'Final',
    predicateLabel: "Figma file contains frame 'Final'",
  },
  {
    id: 'notion-delivered',
    label: "Page text 'DELIVERED'",
    title: 'Security Report Publication',
    description: 'Publish the final milestone remediation report containing the marker DELIVERED.',
    deliverableUrl: '/api/demo-deliverable/notion-spec-delivered',
    predicateType: 'text_contains',
    parsePath: '$',
    parseType: 'text',
    expectedValue: 'DELIVERED',
    predicateLabel: "public page contains text 'DELIVERED'",
  },
  {
    id: 'gh-open-fail',
    label: 'Open PR (Mismatch Test)',
    title: 'Gas Optimization Draft PR',
    description: 'Demonstrates automated mismatch rejection when a PR is still open instead of merged.',
    deliverableUrl: '/api/demo-deliverable/github-pr-open',
    predicateType: 'json_equals',
    parsePath: '$.state',
    parseType: 'json',
    expectedValue: 'merged',
    predicateLabel: 'PR state === merged',
  },
];

export default function CreateEscrowPage() {
  const router = useRouter();
  const { notify } = useToast();
  const { executionMode, setExecutionMode, wallet, contractAddress, createEscrow } = useEscrow();

  const [title, setTitle] = useState(PRESETS[0].title);
  const [description, setDescription] = useState(PRESETS[0].description);
  const [freelancerAddress, setFreelancerAddress] = useState(DEMO_FREELANCER_ADDRESS);
  const [amountBnb, setAmountBnb] = useState('0.50');
  const [deliverableUrl, setDeliverableUrl] = useState(PRESETS[0].deliverableUrl);
  const [predicateType, setPredicateType] = useState<PredicateType>(PRESETS[0].predicateType);
  const [parsePath, setParsePath] = useState(PRESETS[0].parsePath);
  const [parseType, setParseType] = useState<'json' | 'text'>(PRESETS[0].parseType);
  const [expectedValue, setExpectedValue] = useState(PRESETS[0].expectedValue);
  const [predicateLabel, setPredicateLabel] = useState(PRESETS[0].predicateLabel);
  const [activePresetId, setActivePresetId] = useState(PRESETS[0].id);
  const [hideRawResponse, setHideRawResponse] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyPreset = (preset: MilestonePreset) => {
    setActivePresetId(preset.id);
    setTitle(preset.title);
    setDescription(preset.description);
    setDeliverableUrl(preset.deliverableUrl);
    setPredicateType(preset.predicateType);
    setParsePath(preset.parsePath);
    setParseType(preset.parseType);
    setExpectedValue(preset.expectedValue);
    setPredicateLabel(preset.predicateLabel);
    setError(null);
  };

  const { domain } = extractDomainAndRedactedPath(deliverableUrl);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Enter a concise milestone title.');
      return;
    }
    if (!isValidEvmAddress(freelancerAddress)) {
      setError('Enter a valid 42-character EVM address (0x...).');
      return;
    }
    const amt = Number(amountBnb);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Enter an escrow amount greater than 0 tBNB.');
      return;
    }
    if (!isSafeHttpUrl(deliverableUrl.trim())) {
      setError('Enter a valid HTTP/HTTPS deliverable URL or built-in fixture path.');
      return;
    }
    if (!predicateLabel.trim()) {
      setError('Provide a clear milestone predicate summary.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createEscrow({
        title,
        description,
        freelancerAddress,
        amountBnb,
        deliverableUrl,
        predicate: {
          type: predicateType,
          label: predicateLabel.trim(),
          parsePath: parsePath.trim() || '$',
          parseType,
          expectedValue: expectedValue.trim(),
          hideRawResponse,
        },
      });
      notify({
        tone: 'success',
        title: 'Escrow created & locked',
        description: `${created.id} · ${created.amountBnb} tBNB locked.`,
      });
      router.push(`/proof/${created.id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not create escrow.';
      setError(msg);
      notify({ tone: 'error', title: 'Escrow creation failed', description: msg });
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-12">
      <Link
        href="/freelancer"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-emerald-300 transition-colors mb-6"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
        Back to Dashboard
      </Link>

      <div className="pb-8 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-300 mb-2">
            New Milestone Escrow · BNB Chain Testnet
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
            Create Escrow
          </h1>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Lock testnet funds and define the zkTLS milestone predicate the AI agent must verify.
          </p>
        </div>

        <div className="inline-flex items-center rounded-full border border-white/[0.1] bg-[#0F172A]/80 p-1 text-xs font-medium self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setExecutionMode('demo')}
            className={`rounded-full px-3.5 py-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              executionMode === 'demo'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Demo Mode
          </button>
          <button
            type="button"
            onClick={() => setExecutionMode('live')}
            className={`rounded-full px-3.5 py-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              executionMode === 'live'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            BNB Testnet Live
          </button>
        </div>
      </div>

      {/* Visual Predicate Builder Chips */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#94A3B8] mr-1">Predicate presets:</span>
        {PRESETS.map((preset) => {
          const active = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                active
                  ? 'border-emerald-400/45 bg-emerald-500/18 text-emerald-200 shadow-[0_0_20px_-8px_rgba(16,185,129,0.75)]'
                  : 'border-white/[0.1] bg-[#0F172A]/75 text-[#CBD5E1] hover:border-emerald-400/30 hover:text-[#F8FAFC]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Form */}
        <div className="lg:col-span-7 glass-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label htmlFor="escrow-title" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Milestone title
              </label>
              <input
                id="escrow-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full rounded-xl border border-white/[0.1] bg-[#070B14]/80 px-4 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-emerald-400/60 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="escrow-desc" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Scope summary
              </label>
              <textarea
                id="escrow-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#070B14]/80 px-4 py-2.5 text-sm text-[#F8FAFC] focus:border-emerald-400/60 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="freelancer-addr" className="text-xs font-medium text-[#CBD5E1]">
                  Freelancer EVM address
                </label>
                <div className="flex items-center gap-2 text-[11px]">
                  {wallet.address && (
                    <button
                      type="button"
                      onClick={() => setFreelancerAddress(wallet.address!)}
                      className="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200 cursor-pointer"
                    >
                      <Wallet className="h-3 w-3" strokeWidth={1.85} />
                      Use wallet
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setFreelancerAddress(DEMO_FREELANCER_ADDRESS)}
                    className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                  >
                    Demo address
                  </button>
                </div>
              </div>
              <input
                id="freelancer-addr"
                type="text"
                value={freelancerAddress}
                onChange={(e) => setFreelancerAddress(e.target.value)}
                placeholder="0x..."
                required
                className="w-full rounded-xl border border-white/[0.1] bg-[#070B14]/80 px-4 py-2.5 text-xs font-mono text-[#F8FAFC] focus:border-emerald-400/60 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="escrow-amount" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Escrow amount
              </label>
              <div className="relative">
                <input
                  id="escrow-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amountBnb}
                  onChange={(e) => setAmountBnb(e.target.value)}
                  required
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B14]/80 px-4 pr-20 py-3 text-base font-mono font-semibold tabular-nums text-[#F8FAFC] focus:border-emerald-400/60 focus:outline-none"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                  tBNB
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-white/[0.08] pt-6 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-[#F8FAFC]">Deliverable &amp; zkTLS Predicate</h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Define the Web2 URL and exact condition attested before funds can be released.
              </p>
            </div>

            <div>
              <label htmlFor="deliverable-url" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Deliverable URL
              </label>
              <input
                id="deliverable-url"
                type="text"
                value={deliverableUrl}
                onChange={(e) => setDeliverableUrl(e.target.value)}
                placeholder="https://api.github.com/repos/owner/repo/pulls/1"
                required
                className="w-full rounded-xl border border-white/[0.1] bg-[#070B14]/80 px-4 py-2.5 text-xs font-mono text-[#F8FAFC] focus:border-emerald-400/60 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="predicate-type" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Rule type
                </label>
                <select
                  id="predicate-type"
                  value={predicateType}
                  onChange={(e) => {
                    const next = e.target.value as PredicateType;
                    setPredicateType(next);
                    if (next === 'text_contains') setParseType('text');
                    else setParseType('json');
                  }}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B14] px-3 py-2.5 text-xs text-[#F8FAFC] focus:border-emerald-400/60 focus:outline-none"
                >
                  <option value="json_equals">JSON field equals</option>
                  <option value="json_gte">JSON number &gt;=</option>
                  <option value="json_contains">JSON contains value</option>
                  <option value="text_contains">Page text contains</option>
                  <option value="ai_criteria">AI semantic criteria</option>
                </select>
              </div>

              <div>
                <label htmlFor="parse-path" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Parse path
                </label>
                <input
                  id="parse-path"
                  type="text"
                  value={parsePath}
                  onChange={(e) => setParsePath(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B14]/80 px-3 py-2.5 text-xs font-mono text-[#F8FAFC] focus:border-emerald-400/60 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="expected-val" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Expected value
                </label>
                <input
                  id="expected-val"
                  type="text"
                  value={expectedValue}
                  onChange={(e) => setExpectedValue(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-[#070B14]/80 px-3 py-2.5 text-xs font-mono text-[#F8FAFC] focus:border-emerald-400/60 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="predicate-label" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Predicate label (recorded in proof)
              </label>
              <input
                id="predicate-label"
                type="text"
                value={predicateLabel}
                onChange={(e) => setPredicateLabel(e.target.value)}
                required
                className="w-full rounded-xl border border-white/[0.1] bg-[#070B14]/80 px-4 py-2.5 text-xs font-mono text-emerald-200 focus:border-emerald-400/60 focus:outline-none"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#94A3B8] cursor-pointer">
              <input
                type="checkbox"
                checked={hideRawResponse}
                onChange={(e) => setHideRawResponse(e.target.checked)}
                className="mt-0.5 rounded accent-emerald-500"
              />
              <span>
                Keep raw response payloads, credentials, and private paths hidden from the public
                zkTLS proof certificate.
              </span>
            </label>
          </div>

          {error && (
            <div className="rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Link
              href="/freelancer"
              className="rounded-full border border-white/[0.12] px-5 py-2.5 text-xs font-medium text-[#CBD5E1] hover:bg-white/[0.05] transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full btn-emerald px-6 py-2.5 text-xs cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2.2} />
              ) : (
                <Lock className="h-3.5 w-3.5" strokeWidth={2.2} />
              )}
              {submitting
                ? executionMode === 'live'
                  ? 'Confirm in wallet...'
                  : 'Locking escrow...'
                : executionMode === 'live'
                  ? 'Lock Funds on BNB Testnet'
                  : 'Create & Lock Escrow'}
              {!submitting && <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />}
            </button>
          </div>
        </div>

        {/* Right: Live Escrow Preview Card */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          <div className="glass-card rounded-2xl border-emerald-400/25 p-6 sm:p-7 space-y-5 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-emerald-500/15 blur-3xl"
            />
            <div className="relative flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <ShieldCheck className="h-4 w-4" strokeWidth={2} />
                Live Escrow Preview
              </span>
              <span className="rounded-full border border-white/[0.12] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-[#CBD5E1]">
                {executionMode === 'live' ? 'BNB Testnet Live' : 'Demo Mode'}
              </span>
            </div>

            <div className="relative">
              <h3 className="text-lg font-semibold text-[#F8FAFC] leading-snug">
                {title.trim() || 'Untitled Milestone Escrow'}
              </h3>
              <p className="mt-3 font-mono text-4xl font-semibold tracking-tight text-[#F8FAFC] tabular-nums">
                {Number.isFinite(Number(amountBnb)) && Number(amountBnb) > 0
                  ? Number(amountBnb).toFixed(2)
                  : '0.00'}{' '}
                <span className="text-base font-medium text-emerald-300">tBNB</span>
              </p>
            </div>

            <dl className="relative divide-y divide-white/[0.08] border-t border-white/[0.08] text-xs">
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#94A3B8]">Network</dt>
                <dd className="font-mono text-[#F8FAFC]">BNB Testnet (0x61)</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#94A3B8]">Freelancer</dt>
                <dd className="font-mono text-[#F8FAFC]">
                  {isValidEvmAddress(freelancerAddress) ? truncateAddress(freelancerAddress, 6) : 'Invalid'}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#94A3B8]">Attested domain</dt>
                <dd className="font-mono text-[#CBD5E1] truncate max-w-[200px]">{domain}</dd>
              </div>
              <div className="py-3">
                <dt className="text-[#94A3B8] mb-1.5">Verified condition</dt>
                <dd className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.08] px-3 py-2 font-mono text-emerald-200 break-words">
                  {predicateLabel || 'Define a predicate'}
                </dd>
              </div>
            </dl>
          </div>

          {executionMode === 'live' && (!wallet.address || !contractAddress) && (
            <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-200 space-y-1.5">
              <p className="font-semibold">Live Mode checklist</p>
              {!wallet.address && <p>• Connect MetaMask in the header.</p>}
              {!contractAddress && (
                <p>
                  • Save your deployed address on the{' '}
                  <Link href="/contract" className="underline underline-offset-2 font-semibold">
                    Contract page
                  </Link>
                  .
                </p>
              )}
            </div>
          )}
        </aside>
      </form>
    </div>
  );
}
