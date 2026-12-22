'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Figma,
  FileText,
  FolderGit2,
  GitBranch,
  HardDrive,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useEscrow } from './escrow-provider';
import { HeroVisual } from './hero-visual';
import { Logo } from './logo';
import { StatusLabel } from './status-badge';
import { truncateAddress } from '@/lib/contract';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Lock Funds in Escrow',
    body: 'Client sets the freelancer address, payout in tBNB, deliverable URL, and exact milestone criteria, locking funds inside FreelanceEscrow.sol.',
    Icon: Lock,
  },
  {
    step: '02',
    title: 'Submit Deliverable URL',
    body: 'Freelancer ships the work on GitHub, Figma, Notion, or Google Drive and marks the escrow Ready for Verification.',
    Icon: FolderGit2,
  },
  {
    step: '03',
    title: 'AI Agent Verifies via Primus zkTLS & Releases Funds',
    body: 'The agent fetches the deliverable over TLS, attests only the agreed evidence without leaking secrets, and releases funds automatically on match.',
    Icon: ShieldCheck,
  },
];

const TRUSTED_SOURCES = [
  { name: 'GitHub', detail: 'PR state & commits', Icon: GitBranch },
  { name: 'Figma', detail: 'Frames & handoff status', Icon: Figma },
  { name: 'Notion', detail: 'Public milestone pages', Icon: FileText },
  { name: 'Google Drive', detail: 'Shared deliverables', Icon: HardDrive },
];

export function LandingOverview() {
  const { escrows } = useEscrow();

  const totalEscrowed = escrows.reduce((sum, item) => sum + (Number(item.amountBnb) || 0), 0);
  const verifiedCount = escrows.filter((item) => item.status === 'released').length;
  const activeCount = escrows.filter(
    (item) =>
      item.status === 'funded' ||
      item.status === 'ready_for_verification' ||
      item.status === 'verifying' ||
      item.status === 'disputed',
  ).length;
  const recentEscrows = escrows.slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14">
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7"
        >
          <div className="flex flex-wrap items-center gap-4 mb-6">
            <Logo size={72} showText={false} />
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Institutional Escrow on BNB Chain Testnet
            </span>
          </div>

          <h1 className="text-[clamp(2.25rem,4.4vw,3.85rem)] font-bold tracking-[-0.03em] leading-[1.06] text-[#F8FAFC] text-balance">
            Trustless Escrow for Freelancers —{' '}
            <span className="bg-gradient-to-r from-[#34D399] via-[#2DD4BF] to-[#10B981] bg-clip-text text-transparent">
              Verified by AI &amp; zkTLS.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-[15px] sm:text-base leading-relaxed text-[#94A3B8]">
            Client funds are locked on-chain and released automatically only when Primus zkTLS
            cryptographically attests that the submitted Web2 deliverable satisfies your milestone
            criteria—no private credentials exposed, no human middlemen.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              href="/create"
              className="inline-flex items-center gap-2 rounded-full btn-emerald px-6 py-3 text-sm whitespace-nowrap shrink-0"
            >
              Create Escrow
              <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
            </Link>
            <Link
              href="/verify"
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-[#0F172A]/80 px-6 py-3 text-sm font-medium text-[#F8FAFC] hover:border-emerald-400/40 hover:bg-emerald-500/10 transition-colors whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-400" strokeWidth={1.9} />
              Verify a Proof
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2} />
              Zero private file leakage
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2} />
              Independently verifiable hashes
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2} />
              EIP-1193 MetaMask ready
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5"
        >
          <HeroVisual />
        </motion.div>
      </section>

      {/* Metrics Strip */}
      <section aria-label="Platform metrics" className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card glass-card-hover rounded-2xl p-6">
          <p className="text-xs font-medium text-[#94A3B8]">Active Escrows</p>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-[#F8FAFC] tabular-nums">
            {activeCount}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">Funded or awaiting verification</p>
        </div>

        <div className="glass-card glass-card-hover rounded-2xl p-6">
          <p className="text-xs font-medium text-[#94A3B8]">Verified Proofs</p>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-emerald-300 tabular-nums">
            {verifiedCount}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">Settled via zkTLS attestation</p>
        </div>

        <div className="glass-card glass-card-hover rounded-2xl p-6">
          <p className="text-xs font-medium text-[#94A3B8]">Total Locked on Testnet</p>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-[#F8FAFC] tabular-nums">
            {totalEscrowed.toFixed(2)}{' '}
            <span className="text-sm font-medium text-emerald-300">tBNB</span>
          </p>
          <p className="mt-1 text-xs text-[#64748B]">BNB Smart Chain Testnet (0x61)</p>
        </div>
      </section>

      {/* Trusted Deliverable Sources Strip */}
      <section className="mt-16">
        <p className="text-xs font-medium text-[#94A3B8] text-center mb-5">
          Trusted deliverable sources attested via Primus zkTLS
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {TRUSTED_SOURCES.map(({ name, detail, Icon }) => (
            <div
              key={name}
              className="glass-card glass-card-hover rounded-2xl px-4 py-3.5 flex items-center gap-3"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-500/10 text-emerald-300">
                <Icon className="h-4 w-4" strokeWidth={1.85} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#F8FAFC] truncate">{name}</p>
                <p className="text-[11px] text-[#94A3B8] truncate">{detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3-Step How It Works Timeline */}
      <section className="mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-emerald-300 mb-2">How it works</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
              Three steps to autonomous milestone settlement.
            </h2>
          </div>
          <Link
            href="/contract"
            className="text-xs font-medium text-emerald-300 hover:text-emerald-200 transition-colors whitespace-nowrap"
          >
            Inspect FreelanceEscrow.sol →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {HOW_IT_WORKS.map(({ step, title, body, Icon }) => (
            <div key={step} className="glass-card glass-card-hover rounded-2xl p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/35 bg-gradient-to-br from-emerald-500/25 to-teal-500/10 font-mono text-sm font-semibold text-emerald-200 shadow-[0_0_24px_-8px_rgba(16,185,129,0.7)]">
                  {step}
                </span>
                <Icon className="h-5 w-5 text-[#64748B]" strokeWidth={1.7} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#F8FAFC] leading-snug">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Escrows Preview */}
      <section className="mt-20">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-medium text-[#94A3B8] mb-1">Live Ledger</p>
            <h2 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">Recent Escrows</h2>
          </div>
          <Link
            href="/freelancer"
            className="text-xs font-medium text-emerald-300 hover:text-emerald-200 transition-colors whitespace-nowrap"
          >
            Open dashboard →
          </Link>
        </div>

        <div className="glass-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                  <th className="py-3.5 px-5">Escrow</th>
                  <th className="py-3.5 px-5 hidden md:table-cell">Predicate</th>
                  <th className="py-3.5 px-5 hidden sm:table-cell">Freelancer</th>
                  <th className="py-3.5 px-5 text-right">Amount</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {recentEscrows.map((escrow) => (
                  <tr key={escrow.id} className="hover:bg-white/[0.025] transition-colors">
                    <td className="py-4 px-5">
                      <div className="font-medium text-[#F8FAFC]">{escrow.title}</div>
                      <div className="text-xs font-mono text-[#94A3B8] mt-0.5">
                        {escrow.id} · {escrow.deliverableDomain}
                      </div>
                    </td>
                    <td className="py-4 px-5 hidden md:table-cell text-xs font-mono text-[#CBD5E1]">
                      {escrow.predicate.label}
                    </td>
                    <td className="py-4 px-5 hidden sm:table-cell text-xs font-mono text-[#94A3B8]">
                      {truncateAddress(escrow.freelancerAddress)}
                    </td>
                    <td className="py-4 px-5 text-right font-mono tabular-nums text-[#F8FAFC] whitespace-nowrap">
                      {Number(escrow.amountBnb).toFixed(2)}{' '}
                      <span className="text-xs text-emerald-300">tBNB</span>
                    </td>
                    <td className="py-4 px-5">
                      <StatusLabel status={escrow.status} />
                    </td>
                    <td className="py-4 px-5 text-right">
                      <Link
                        href={`/proof/${escrow.id}`}
                        className="text-xs font-medium text-emerald-300 hover:text-emerald-200 transition-colors whitespace-nowrap"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
