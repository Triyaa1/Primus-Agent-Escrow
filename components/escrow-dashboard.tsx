'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  LayoutGrid,
  List,
  Plus,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useEscrow } from '@/components/escrow-provider';
import { StatusLabel } from '@/components/status-badge';
import { useToast } from '@/components/toast-provider';
import { isSafeHttpUrl, truncateAddress, truncateHash } from '@/lib/contract';
import { DEMO_DELIVERABLE_FIXTURES } from '@/lib/demo-fixtures';
import type { EscrowRecord, EscrowStatus } from '@/lib/types';

type FilterTab = 'all' | 'active' | 'released' | 'issues';

function matchesFilter(status: EscrowStatus, tab: FilterTab): boolean {
  if (tab === 'all') return true;
  if (tab === 'active') {
    return status === 'funded' || status === 'ready_for_verification' || status === 'verifying';
  }
  if (tab === 'released') return status === 'released';
  return status === 'mismatch' || status === 'disputed' || status === 'refunded';
}

export function EscrowDashboard({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  const { notify } = useToast();
  const {
    escrows,
    executionMode,
    setExecutionMode,
    submitDeliverable,
    verifyEscrow,
  } = useEscrow();

  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [query, setQuery] = useState('');
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [draftUrl, setDraftUrl] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return escrows.filter((item) => {
      if (!matchesFilter(item.status, filterTab)) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.deliverableDomain.toLowerCase().includes(q) ||
        item.freelancerAddress.toLowerCase().includes(q) ||
        item.predicate.label.toLowerCase().includes(q)
      );
    });
  }, [escrows, filterTab, query]);

  const handleStartSubmit = (escrow: EscrowRecord) => {
    setSubmittingId(escrow.id);
    setDraftUrl(escrow.deliverableUrl);
  };

  const handleConfirmSubmit = (escrowId: string) => {
    if (!draftUrl.trim() || !isSafeHttpUrl(draftUrl.trim())) {
      notify({
        tone: 'error',
        title: 'Invalid deliverable URL',
        description: 'Enter a valid HTTP/HTTPS URL or built-in fixture path.',
      });
      return;
    }
    submitDeliverable(escrowId, draftUrl.trim());
    setSubmittingId(null);
    notify({
      tone: 'success',
      title: 'Deliverable submitted',
      description: `${escrowId} is now marked Ready for Verification.`,
    });
  };

  const handleVerify = async (escrowId: string) => {
    setBusyId(escrowId);
    try {
      const result = await verifyEscrow(escrowId);
      notify({
        tone: result.predicateMatched ? 'success' : 'warning',
        title: result.predicateMatched ? 'Verified & Released' : 'Predicate Mismatch',
        description: result.predicateMatched
          ? `Proof ${truncateHash(result.proofHash, 6, 4)} confirmed.`
          : result.reason,
      });
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Verification failed',
        description: err instanceof Error ? err.message : 'Unable to verify deliverable.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-8 border-b border-white/[0.08]">
        <div>
          <p className="text-xs font-semibold text-emerald-300 mb-2">{eyebrow}</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">{title}</h1>
          <p className="mt-2 text-sm text-[#94A3B8] max-w-2xl">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="inline-flex items-center rounded-full border border-white/[0.1] bg-[#0F172A]/80 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setExecutionMode('demo')}
              className={`rounded-full px-3 py-1 transition-colors cursor-pointer whitespace-nowrap ${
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
              className={`rounded-full px-3 py-1 transition-colors cursor-pointer whitespace-nowrap ${
                executionMode === 'live'
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              BNB Live
            </button>
          </div>

          <Link
            href="/create"
            className="inline-flex items-center gap-1.5 rounded-full btn-emerald px-4 py-2 text-xs whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
            Create Escrow
          </Link>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-full border border-white/[0.08] bg-[#0F172A]/75 p-1 text-xs font-medium">
            {(
              [
                ['all', 'All'],
                ['active', 'Active'],
                ['released', 'Released'],
                ['issues', 'Issues'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilterTab(value)}
                className={`rounded-full px-3.5 py-1 transition-colors cursor-pointer whitespace-nowrap ${
                  filterTab === value
                    ? 'bg-emerald-500/18 text-emerald-200'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center rounded-full border border-white/[0.08] bg-[#0F172A]/75 p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Card grid view"
              className={`rounded-full p-1.5 transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-emerald-500/20 text-emerald-300' : 'text-[#94A3B8]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.85} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`rounded-full p-1.5 transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-emerald-500/20 text-emerald-300' : 'text-[#94A3B8]'
              }`}
            >
              <List className="h-3.5 w-3.5" strokeWidth={1.85} />
            </button>
          </div>
        </div>

        <div className="relative w-full lg:w-80">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
            strokeWidth={1.8}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, milestone, domain, or address"
            aria-label="Search escrows"
            className="w-full rounded-full border border-white/[0.1] bg-[#0F172A]/80 pl-10 pr-4 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:border-emerald-400/60 focus:outline-none"
          />
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="mt-8 glass-card rounded-2xl px-6 py-16 text-center">
          <p className="text-base font-semibold text-[#F8FAFC]">No escrows match your filters</p>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Try clearing your search or create a new milestone escrow.
          </p>
          <Link
            href="/create"
            className="mt-6 inline-flex items-center gap-2 rounded-full btn-emerald px-5 py-2.5 text-xs"
          >
            Create Escrow
          </Link>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((escrow) => {
            const isSubmitting = submittingId === escrow.id;
            const isBusy = busyId === escrow.id || escrow.status === 'verifying';
            return (
              <div key={escrow.id} className="glass-card glass-card-hover rounded-2xl p-6 flex flex-col gap-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="font-mono text-xs font-medium text-[#94A3B8]">{escrow.id}</span>
                      <StatusLabel status={escrow.status} />
                    </div>
                    <h2 className="text-lg font-semibold tracking-tight text-[#F8FAFC]">
                      <Link href={`/proof/${escrow.id}`} className="hover:text-emerald-300 transition-colors">
                        {escrow.title}
                      </Link>
                    </h2>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xl font-semibold text-[#F8FAFC] tabular-nums">
                      {Number(escrow.amountBnb).toFixed(2)}
                    </p>
                    <p className="font-mono text-[11px] text-emerald-300">tBNB</p>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#94A3B8] line-clamp-2">
                  {escrow.description}
                </p>

                <div className="rounded-xl border border-white/[0.06] bg-[#070B14]/70 px-3.5 py-2.5 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#64748B]">Source</span>
                    <span className="font-mono text-[#CBD5E1] truncate">{escrow.deliverableDomain}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#64748B]">Predicate</span>
                    <span className="font-mono text-emerald-200 truncate">{escrow.predicate.label}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#64748B]">Freelancer</span>
                    <span className="font-mono text-[#CBD5E1]">
                      {truncateAddress(escrow.freelancerAddress)}
                    </span>
                  </div>
                </div>

                {isSubmitting && (
                  <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.05] p-3.5 space-y-2.5">
                    <label htmlFor={`submit-${escrow.id}`} className="block text-[11px] font-medium text-emerald-200">
                      Deliverable URL
                    </label>
                    <input
                      id={`submit-${escrow.id}`}
                      type="text"
                      value={draftUrl}
                      onChange={(e) => setDraftUrl(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.12] bg-[#070B14] px-3 py-2 text-xs font-mono text-[#F8FAFC] focus:border-emerald-400/60 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {Object.values(DEMO_DELIVERABLE_FIXTURES).map((fixture) => (
                        <button
                          key={fixture.slug}
                          type="button"
                          onClick={() => setDraftUrl(`/api/demo-deliverable/${fixture.slug}`)}
                          className="rounded-full border border-white/[0.1] bg-white/[0.03] px-2 py-0.5 text-[#94A3B8] hover:text-emerald-200 hover:border-emerald-400/35 cursor-pointer"
                        >
                          {fixture.slug}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleConfirmSubmit(escrow.id)}
                        className="rounded-full btn-emerald px-4 py-1.5 text-xs cursor-pointer"
                      >
                        Mark Ready
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubmittingId(null)}
                        className="rounded-full border border-white/[0.12] px-3 py-1.5 text-xs text-[#CBD5E1] hover:bg-white/[0.05] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                  {(escrow.status === 'funded' || escrow.status === 'mismatch') && (
                    <button
                      type="button"
                      onClick={() => handleStartSubmit(escrow)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-[#F8FAFC] hover:border-emerald-400/40 hover:bg-emerald-500/10 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5 text-emerald-300" strokeWidth={1.85} />
                      {escrow.status === 'mismatch' ? 'Resubmit Deliverable' : 'Submit Deliverable'}
                    </button>
                  )}

                  {(escrow.status === 'ready_for_verification' ||
                    escrow.status === 'mismatch' ||
                    escrow.status === 'verifying') && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleVerify(escrow.id)}
                      className="inline-flex items-center gap-1.5 rounded-full btn-emerald px-4 py-2 text-xs cursor-pointer whitespace-nowrap"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.1} />
                      {isBusy ? 'Verifying...' : 'Run Verification'}
                    </button>
                  )}

                  <Link
                    href={`/proof/${escrow.id}`}
                    className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-emerald-300 hover:text-emerald-200 transition-colors whitespace-nowrap"
                  >
                    {escrow.verification ? 'Proof Certificate' : 'Details'}
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.85} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 glass-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                  <th className="py-3.5 px-5">Escrow</th>
                  <th className="py-3.5 px-5 hidden md:table-cell">Predicate</th>
                  <th className="py-3.5 px-5 text-right">Amount</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {filtered.map((escrow) => (
                  <tr key={escrow.id} className="hover:bg-white/[0.025] transition-colors">
                    <td className="py-4 px-5">
                      <div className="text-sm font-medium text-[#F8FAFC]">{escrow.title}</div>
                      <div className="font-mono text-[#94A3B8] mt-0.5">
                        {escrow.id} · {escrow.deliverableDomain}
                      </div>
                    </td>
                    <td className="py-4 px-5 hidden md:table-cell font-mono text-emerald-200">
                      {escrow.predicate.label}
                    </td>
                    <td className="py-4 px-5 text-right font-mono tabular-nums text-[#F8FAFC] whitespace-nowrap">
                      {Number(escrow.amountBnb).toFixed(2)}{' '}
                      <span className="text-emerald-300">tBNB</span>
                    </td>
                    <td className="py-4 px-5">
                      <StatusLabel status={escrow.status} />
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <Link
                        href={`/proof/${escrow.id}`}
                        className="font-medium text-emerald-300 hover:text-emerald-200"
                      >
                        Open →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
