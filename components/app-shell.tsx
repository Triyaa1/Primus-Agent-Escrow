'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import {
  ClipboardList,
  Copy,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { useEscrow } from './escrow-provider';
import { Logo } from './logo';
import { useToast } from './toast-provider';
import { truncateAddress } from '@/lib/contract';

const NAV_ITEMS = [
  { href: '/', label: 'Overview', short: 'Home', Icon: LayoutDashboard },
  { href: '/create', label: 'Create Escrow', short: 'Create', Icon: FilePlus2 },
  { href: '/freelancer', label: 'Freelancer', short: 'Freelancer', Icon: UserCheck },
  { href: '/verify', label: 'Verify Proof', short: 'Verify', Icon: ShieldCheck },
  { href: '/audit', label: 'Audit Log', short: 'Audit', Icon: ClipboardList },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { notify } = useToast();
  const {
    executionMode,
    setExecutionMode,
    wallet,
    isBnbTestnet,
    connectWallet,
    disconnectWallet,
    switchToBnbTestnet,
  } = useEscrow();

  const [walletMenuOpen, setWalletMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [serverFlags, setServerFlags] = useState<{
    mockPrimus: boolean;
    mockEscrow: boolean;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setServerFlags({
          mockPrimus: Boolean(data.mockPrimus),
          mockEscrow: Boolean(data.mockEscrow),
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setWalletMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/freelancer' && pathname.startsWith('/escrows')) return true;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const showDemoRibbon =
    executionMode === 'demo' || Boolean(serverFlags?.mockPrimus) || Boolean(serverFlags?.mockEscrow);

  const handleCopyWallet = async () => {
    if (!wallet.address) return;
    try {
      await navigator.clipboard.writeText(wallet.address);
      notify({
        tone: 'success',
        title: 'Address copied',
        description: truncateAddress(wallet.address, 6),
      });
    } catch {
      notify({ tone: 'error', title: 'Clipboard unavailable' });
    }
  };

  const handleConnect = async () => {
    await connectWallet();
    if (typeof window !== 'undefined' && window.ethereum) {
      notify({
        tone: 'info',
        title: 'Wallet request sent',
        description: 'Approve the connection prompt in your wallet extension.',
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col fintech-backdrop text-[#F8FAFC]">
      {/* Slim Demo Mode Status Ribbon */}
      {showDemoRibbon && (
        <div className="border-b border-emerald-500/20 bg-emerald-500/[0.07] backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 sm:px-6 lg:px-8 py-1.5 text-[11px] text-emerald-200">
            <div className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-medium text-emerald-100">Demo Mode Active</span>
              <span className="hidden sm:inline text-emerald-200/75">
                · {serverFlags?.mockPrimus ? 'Simulated zkTLS Attestation' : 'Primus zkTLS Ready'} ·{' '}
                {executionMode === 'demo' ? 'Local Escrow Simulation' : 'BNB Testnet Live'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const next = executionMode === 'demo' ? 'live' : 'demo';
                  setExecutionMode(next);
                  notify({
                    tone: 'info',
                    title: next === 'live' ? 'Switched to BNB Testnet Live' : 'Switched to Demo Mode',
                  });
                }}
                className="font-medium text-emerald-300 hover:text-emerald-100 underline underline-offset-2 transition-colors cursor-pointer"
              >
                {executionMode === 'demo' ? 'Switch to Live' : 'Use Demo Mode'}
              </button>
              <Link
                href="/contract"
                className="hidden sm:inline text-emerald-200/80 hover:text-emerald-100 transition-colors"
              >
                Contract
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Glassmorphic Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#070B14]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Logo */}
          <Link href="/" className="rounded-lg focus-visible:outline-emerald-400 shrink-0">
            <Logo size={40} showText={true} />
          </Link>

          {/* Center: Segmented Pill Navigation Tabs */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#0F172A]/75 p-1 backdrop-blur-md"
          >
            {NAV_ITEMS.map(({ href, label, Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active ? 'text-emerald-200' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full border border-emerald-400/35 bg-emerald-500/15 shadow-[0_0_20px_-6px_rgba(16,185,129,0.65)]"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" strokeWidth={1.8} />
                  <span className="relative z-10">{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Network Pill + Wallet Pill + Primary CTA */}
          <div className="flex items-center gap-2.5 shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={async () => {
                if (wallet.address && !isBnbTestnet) {
                  const ok = await switchToBnbTestnet();
                  notify({
                    tone: ok ? 'success' : 'warning',
                    title: ok ? 'Switched to BNB Testnet' : 'Network switch cancelled',
                  });
                } else {
                  notify({
                    tone: 'info',
                    title: 'BNB Smart Chain Testnet',
                    description: 'Chain ID 97 (0x61)',
                  });
                }
              }}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#0F172A]/80 px-3 py-1.5 text-[11px] font-medium text-[#CBD5E1] hover:border-emerald-400/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isBnbTestnet && wallet.address ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              BNB Testnet
            </button>

            {wallet.address ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setWalletMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-mono font-medium text-emerald-200 hover:bg-emerald-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {truncateAddress(wallet.address)}
                </button>
                {walletMenuOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-white/[0.12] bg-[#0B1220]/95 p-4 shadow-2xl backdrop-blur-xl z-50">
                    <p className="text-[11px] font-medium text-[#94A3B8] mb-1">Connected wallet</p>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <p className="font-mono text-xs text-[#F8FAFC] break-all">
                        {truncateAddress(wallet.address, 6)}
                      </p>
                      <button
                        type="button"
                        onClick={handleCopyWallet}
                        className="rounded-lg border border-white/[0.1] p-1.5 text-[#CBD5E1] hover:text-emerald-300 hover:border-emerald-400/35 transition-colors cursor-pointer"
                        aria-label="Copy wallet address"
                      >
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                    <p className="text-xs text-[#94A3B8] mb-3 border-t border-white/[0.08] pt-3">
                      Network:{' '}
                      <span className="font-medium text-[#F8FAFC]">
                        {isBnbTestnet ? 'BNB Testnet (0x61)' : wallet.chainId || 'Other network'}
                      </span>
                    </p>
                    <div className="flex flex-col gap-2">
                      {!isBnbTestnet && (
                        <button
                          type="button"
                          onClick={async () => {
                            await switchToBnbTestnet();
                            setWalletMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/12 px-3 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20 transition-colors cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Switch to BNB Testnet
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          disconnectWallet();
                          setWalletMenuOpen(false);
                          notify({ tone: 'info', title: 'Wallet disconnected' });
                        }}
                        className="flex w-full items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/[0.08] transition-colors cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Disconnect
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleConnect}
                disabled={wallet.isConnecting}
                className="rounded-full border border-white/[0.14] bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-[#F8FAFC] hover:border-emerald-400/40 hover:bg-emerald-500/12 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {wallet.isConnecting ? 'Connecting...' : 'Connect Wallet'}
              </button>
            )}

            <Link
              href="/create"
              className="hidden xl:inline-flex items-center gap-1.5 rounded-full btn-emerald px-4 py-1.5 text-xs whitespace-nowrap shrink-0"
            >
              Create Escrow
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.12] bg-[#0F172A]/80 text-[#F8FAFC] cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" strokeWidth={1.8} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.8} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile drawer"
            className="lg:hidden border-t border-white/[0.08] bg-[#0B1220]/95 backdrop-blur-xl px-4 py-3 flex flex-col gap-1"
          >
            {NAV_ITEMS.map(({ href, label, Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'border border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                      : 'text-[#CBD5E1] hover:bg-white/[0.05]'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.8} />
                  {label}
                </Link>
              );
            })}
            <Link
              href="/contract"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#94A3B8] hover:bg-white/[0.05]"
            >
              Smart Contract
            </Link>
          </nav>
        )}
      </header>

      {wallet.error && (
        <div className="border-b border-amber-500/25 bg-amber-500/10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2 text-xs text-amber-200">
            {wallet.error}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 pb-24 lg:pb-12">{children}</main>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] bg-[#070B14]/85 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-md">
            <Logo size={36} showText={true} alwaysShowText />
            <p className="text-xs leading-relaxed text-[#94A3B8]">
              Smart-locked escrow for freelancers, verified automatically by AI and Primus zkTLS.
            </p>
            <p className="text-[11px] text-[#64748B]">
              BNB Smart Chain Testnet (Chain ID 97 / 0x61) — do not lock mainnet assets.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#94A3B8]">
            <Link href="/escrows" className="hover:text-emerald-300 transition-colors">
              Workbench
            </Link>
            <Link href="/freelancer" className="hover:text-emerald-300 transition-colors">
              Freelancer
            </Link>
            <Link href="/verify" className="hover:text-emerald-300 transition-colors">
              Verify Proof
            </Link>
            <Link href="/audit" className="hover:text-emerald-300 transition-colors">
              Audit Log
            </Link>
            <Link href="/contract" className="hover:text-emerald-300 transition-colors">
              Smart Contract
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile quick tabs"
        className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.1] bg-[#070B14]/92 backdrop-blur-xl px-2 py-1.5"
      >
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map(({ href, short, Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-medium transition-colors ${
                  active ? 'text-emerald-300 bg-emerald-500/12' : 'text-[#94A3B8]'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.85} />
                <span className="truncate">{short}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
