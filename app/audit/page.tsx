'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Download, RotateCcw, Search } from 'lucide-react';
import { useEscrow } from '@/components/escrow-provider';
import { Logo } from '@/components/logo';
import { StatusLabel } from '@/components/status-badge';
import { useToast } from '@/components/toast-provider';
import { truncateAddress, truncateHash } from '@/lib/contract';
import type { EscrowStatus } from '@/lib/types';

const ACTION_LABELS: Record<string, string> = {
  escrow_created: 'Escrow Created',
  deliverable_submitted: 'Deliverable Ready',
  verification_passed: 'Proof Verified',
  verification_mismatch: 'Predicate Mismatch',
  funds_released: 'Funds Released',
  escrow_refunded: 'Escrow Refunded',
  dispute_raised: 'Dispute Raised',
  independent_verify: 'Independent Check',
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function AuditLogPage() {
  const { notify } = useToast();
  const { escrows, auditEvents, resetDemoData } = useEscrow();
  const [tab, setTab] = useState<'timeline' | 'escrows'>('timeline');
  const [statusFilter, setStatusFilter] = useState<'all' | EscrowStatus>('all');
  const [search, setSearch] = useState('');

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditEvents.filter((evt) => {
      if (!q) return true;
      return (
        evt.escrowId.toLowerCase().includes(q) ||
        evt.escrowTitle.toLowerCase().includes(q) ||
        evt.summary.toLowerCase().includes(q) ||
        (evt.proofHash || '').toLowerCase().includes(q)
      );
    });
  }, [auditEvents, search]);

  const filteredEscrows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return escrows.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.deliverableDomain.toLowerCase().includes(q) ||
        (item.verification?.proofHash || '').toLowerCase().includes(q)
      );
    });
  }, [escrows, search, statusFilter]);

  const handleExport = () => {
    const report = JSON.stringify({ exportedAt: new Date().toISOString(), escrows, auditEvents }, null, 2);
    const blob = new Blob([report], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `primus-agent-escrow-audit-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    notify({ tone: 'success', title: 'Audit report exported', description: 'Downloaded JSON ledger.' });
  };

  const handleReset = () => {
    resetDemoData();
    notify({ tone: 'info', title: 'Demo data restored', description: 'Seed escrows reloaded.' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-white/[0.08]">
        <div className="flex items-center gap-3.5">
          <Logo size={42} showText={false} />
          <div>
            <p className="text-xs font-semibold text-emerald-300 mb-1">
              Audit Ledger · {escrows.length} Escrows · {auditEvents.length} Events
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
              Audit Log
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#F8FAFC] hover:border-emerald-400/35 hover:bg-emerald-500/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-emerald-300" strokeWidth={1.85} />
            Export JSON
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.03] px-4 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.85} />
            Reset Demo Data
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-full border border-white/[0.08] bg-[#0F172A]/80 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setTab('timeline')}
              className={`rounded-full px-3.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'timeline' ? 'bg-emerald-500/20 text-emerald-200' : 'text-[#94A3B8]'
              }`}
            >
              Event Timeline
            </button>
            <button
              type="button"
              onClick={() => setTab('escrows')}
              className={`rounded-full px-3.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'escrows' ? 'bg-emerald-500/20 text-emerald-200' : 'text-[#94A3B8]'
              }`}
            >
              Proof Records
            </button>
          </div>

          {tab === 'escrows' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'funded', 'ready_for_verification', 'released', 'mismatch', 'disputed', 'refunded'] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                      statusFilter === st
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                        : 'border-white/[0.08] bg-white/[0.02] text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {st.replaceAll('_', ' ')}
                  </button>
                ),
              )}
            </div>
          )}
        </div>

        <div className="relative w-full lg:w-80">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
            strokeWidth={1.8}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, domain, or proof hash"
            aria-label="Search audit log"
            className="w-full rounded-full border border-white/[0.1] bg-[#0F172A]/80 pl-10 pr-4 py-2 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:border-emerald-400/60 focus:outline-none"
          />
        </div>
      </div>

      {tab === 'timeline' ? (
        <div className="mt-6 glass-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                  <th className="py-3.5 px-5">Timestamp</th>
                  <th className="py-3.5 px-5">Event</th>
                  <th className="py-3.5 px-5">Escrow</th>
                  <th className="py-3.5 px-5 hidden md:table-cell">Details</th>
                  <th className="py-3.5 px-5 hidden lg:table-cell">Proof / Tx</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {filteredEvents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-14 px-5 text-center text-[#94A3B8]">
                      <div className="flex flex-col items-center gap-2.5">
                        <Logo size={36} showText={false} />
                        <span>No audit events match your search.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredEvents.map((evt) => (
                    <tr key={evt.id} className="hover:bg-white/[0.025] transition-colors">
                      <td className="py-4 px-5 font-mono text-[#94A3B8] tabular-nums whitespace-nowrap">
                        {formatDate(evt.timestamp)}
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        <span className="font-semibold text-[#F8FAFC]">
                          {ACTION_LABELS[evt.action] || evt.action}
                        </span>
                        <span className="block text-[11px] text-[#64748B]">{evt.actor}</span>
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        <Link
                          href={`/proof/${evt.escrowId}`}
                          className="font-mono font-medium text-emerald-300 hover:text-emerald-200"
                        >
                          {evt.escrowId}
                        </Link>
                      </td>
                      <td className="py-4 px-5 hidden md:table-cell text-[#CBD5E1] max-w-md">
                        {evt.summary}
                      </td>
                      <td className="py-4 px-5 hidden lg:table-cell font-mono text-[#94A3B8] whitespace-nowrap">
                        {evt.proofHash
                          ? `proof ${truncateHash(evt.proofHash, 6, 4)}`
                          : evt.txHash
                            ? `tx ${truncateHash(evt.txHash, 6, 4)}`
                            : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="mt-6 glass-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                  <th className="py-3.5 px-5">Escrow</th>
                  <th className="py-3.5 px-5 hidden md:table-cell">Freelancer</th>
                  <th className="py-3.5 px-5 text-right">Amount</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 hidden lg:table-cell">Proof Hash</th>
                  <th className="py-3.5 px-5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {filteredEscrows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-14 px-5 text-center text-[#94A3B8]">
                      <div className="flex flex-col items-center gap-2.5">
                        <Logo size={36} showText={false} />
                        <span>No escrow proof records match your filters.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredEscrows.map((item) => (
                    <tr key={item.id} className="hover:bg-white/[0.025] transition-colors">
                      <td className="py-4 px-5">
                        <div className="text-sm font-medium text-[#F8FAFC]">{item.title}</div>
                        <div className="font-mono text-[#94A3B8]">
                          {item.id} · {item.deliverableDomain}
                        </div>
                      </td>
                      <td className="py-4 px-5 hidden md:table-cell font-mono text-[#CBD5E1]">
                        {truncateAddress(item.freelancerAddress)}
                      </td>
                      <td className="py-4 px-5 text-right font-mono tabular-nums text-[#F8FAFC] whitespace-nowrap">
                        {Number(item.amountBnb).toFixed(2)}{' '}
                        <span className="text-emerald-300">tBNB</span>
                      </td>
                      <td className="py-4 px-5">
                        <StatusLabel status={item.status} />
                      </td>
                      <td className="py-4 px-5 hidden lg:table-cell font-mono text-[#94A3B8]">
                        {item.verification?.proofHash
                          ? truncateHash(item.verification.proofHash, 8, 6)
                          : 'Pending'}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <Link
                          href={`/proof/${item.id}`}
                          className="font-medium text-emerald-300 hover:text-emerald-200 whitespace-nowrap"
                        >
                          Open →
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
