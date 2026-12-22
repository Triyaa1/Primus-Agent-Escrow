'use client';

import { motion } from 'motion/react';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';

export function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[490px] py-6 sm:py-8">
      {/* Ambient radial emerald/teal glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/20 blur-[90px]"
      />

      {/* Decorative SVG node connectors */}
      <svg
        aria-hidden="true"
        viewBox="0 0 480 380"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
        fill="none"
      >
        <path
          d="M90 88 C 190 88, 190 190, 240 190 C 290 190, 310 290, 385 290"
          stroke="url(#emeraldLine)"
          strokeWidth="1.5"
          strokeDasharray="5 6"
        />
        <circle cx="90" cy="88" r="4" fill="#10B981" />
        <circle cx="240" cy="190" r="5" fill="#14B8A6" />
        <circle cx="385" cy="290" r="4" fill="#34D399" />
        <defs>
          <linearGradient id="emeraldLine" x1="0" y1="0" x2="480" y2="380" gradientUnits="userSpaceOnUse">
            <stop stopColor="#10B981" stopOpacity="0.8" />
            <stop offset="0.5" stopColor="#14B8A6" stopOpacity="0.9" />
            <stop offset="1" stopColor="#34D399" stopOpacity="0.6" />
          </linearGradient>
        </defs>
      </svg>

      <div className="relative flex flex-col gap-4">
        {/* Card 1: Locked Escrow */}
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          className="glass-card ml-0 sm:mr-14 rounded-2xl p-5"
        >
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[#CBD5E1]">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-500/12 text-emerald-300">
                <Lock className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
              Escrow Locked
            </span>
            <span className="font-mono text-[11px] text-[#94A3B8]">ESC-2041</span>
          </div>
          <div className="mt-4 flex items-baseline justify-between gap-4">
            <p className="font-mono text-2xl font-semibold tracking-tight text-[#F8FAFC] tabular-nums">
              1.25 <span className="text-sm font-medium text-emerald-300">tBNB</span>
            </p>
            <span className="font-mono text-[11px] text-[#94A3B8]">BNB Testnet</span>
          </div>
        </motion.div>

        {/* Card 2: zkTLS Verification Pulse */}
        <motion.div
          animate={{ y: [0, 5, 0] }}
          transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
          className="glass-card mx-0 sm:mx-6 rounded-2xl border-emerald-400/30 p-5"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="emerald-ring-pulse flex h-8 w-8 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
                <ShieldCheck className="h-4 w-4" strokeWidth={2} />
              </span>
              <div>
                <p className="text-xs font-semibold text-[#F8FAFC]">Primus zkTLS Attestation</p>
                <p className="font-mono text-[11px] text-[#94A3B8]">api.github.com · redacted</p>
              </div>
            </div>
            <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              Verified
            </span>
          </div>
          <div className="mt-4 rounded-xl border border-white/[0.06] bg-[#070B14]/75 px-3.5 py-2.5 font-mono text-[11px] text-emerald-200 flex items-center justify-between gap-2">
            <span className="truncate">$.state === &quot;merged&quot;</span>
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" strokeWidth={2} />
          </div>
        </motion.div>

        {/* Card 3: Settlement Proof */}
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 5.8, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
          className="glass-card mr-0 sm:ml-14 rounded-2xl p-4"
        >
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-medium text-[#CBD5E1]">Auto-released to freelancer</span>
            <span className="font-mono text-[11px] text-emerald-300">releaseFunds()</span>
          </div>
          <p className="mt-2 font-mono text-[11px] text-[#94A3B8] truncate">
            Proof: 0x94d3b7e1c2a8f5d4e6b9012a...b1c2d
          </p>
        </motion.div>
      </div>
    </div>
  );
}
