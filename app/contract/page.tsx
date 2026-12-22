'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { useEscrow } from '@/components/escrow-provider';
import { useToast } from '@/components/toast-provider';
import {
  BNB_TESTNET_CONFIG,
  FREELANCE_ESCROW_ABI,
  FREELANCE_ESCROW_SOLIDITY,
  isValidEvmAddress,
} from '@/lib/contract';

export default function ContractPage() {
  const { notify } = useToast();
  const { contractAddress, setContractAddress, switchToBnbTestnet, wallet, isBnbTestnet } = useEscrow();
  const [draftAddress, setDraftAddress] = useState(contractAddress);
  const [copiedBlock, setCopiedBlock] = useState<'sol' | 'abi' | null>(null);

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftAddress.trim();
    if (trimmed && !isValidEvmAddress(trimmed)) {
      notify({
        tone: 'error',
        title: 'Invalid contract address',
        description: 'Enter a valid 42-character EVM address (0x...).',
      });
      return;
    }
    setContractAddress(trimmed);
    notify({
      tone: 'success',
      title: trimmed ? 'Contract address saved' : 'Contract address cleared',
      description: trimmed ? 'Ready for BNB Testnet Live transactions.' : undefined,
    });
  };

  const handleCopy = async (kind: 'sol' | 'abi') => {
    const content =
      kind === 'sol' ? FREELANCE_ESCROW_SOLIDITY : JSON.stringify(FREELANCE_ESCROW_ABI, null, 2);
    try {
      await navigator.clipboard.writeText(content);
      setCopiedBlock(kind);
      notify({
        tone: 'success',
        title: kind === 'sol' ? 'Solidity source copied' : 'ABI JSON copied',
      });
      window.setTimeout(() => setCopiedBlock(null), 1600);
    } catch {
      notify({ tone: 'error', title: 'Clipboard unavailable' });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-12 space-y-8">
      <div className="pb-8 border-b border-white/[0.08]">
        <p className="text-xs font-semibold text-emerald-300 mb-2">
          On-Chain Settlement · BNB Smart Chain Testnet (0x61)
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
          Smart Contract &amp; Primus zkTLS
        </h1>
        <p className="mt-2 text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
          Deploy <code className="font-mono text-emerald-200">FreelanceEscrow.sol</code> to BNB
          Chain Testnet and save its address below to enable live MetaMask escrow transactions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">BNB Chain Testnet Parameters</h2>
          <dl className="divide-y divide-white/[0.07] text-xs">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#94A3B8]">Network Name</dt>
              <dd className="text-[#F8FAFC] font-medium">{BNB_TESTNET_CONFIG.chainName}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#94A3B8]">Chain ID</dt>
              <dd className="font-mono text-emerald-300">
                {BNB_TESTNET_CONFIG.chainIdDecimal} ({BNB_TESTNET_CONFIG.chainId})
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#94A3B8]">Currency Symbol</dt>
              <dd className="font-mono text-[#F8FAFC]">
                {BNB_TESTNET_CONFIG.nativeCurrency.symbol}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#94A3B8]">RPC URL</dt>
              <dd className="font-mono text-[#CBD5E1] truncate max-w-[260px]">
                {BNB_TESTNET_CONFIG.rpcUrls[0]}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={switchToBnbTestnet}
              className="rounded-full btn-emerald px-5 py-2 text-xs cursor-pointer whitespace-nowrap"
            >
              {isBnbTestnet && wallet.address
                ? 'Connected to BNB Testnet'
                : 'Add / Switch BNB Testnet'}
            </button>
            <a
              href={BNB_TESTNET_CONFIG.faucetUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300 hover:text-emerald-200"
            >
              Get tBNB from Faucet
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.8} />
            </a>
          </div>
        </section>

        <section className="lg:col-span-6 glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Deployed Contract Address</h2>
          <p className="text-xs text-[#94A3B8] leading-relaxed">
            Optional for live on-chain escrows. Saved in your browser or set server-side via{' '}
            <code className="font-mono text-emerald-200">NEXT_PUBLIC_ESCROW_CONTRACT_ADDRESS</code>.
          </p>
          <form onSubmit={handleSaveAddress} className="space-y-3">
            <input
              type="text"
              value={draftAddress}
              onChange={(e) => setDraftAddress(e.target.value)}
              placeholder="0x... (deployed FreelanceEscrow.sol address)"
              className="w-full rounded-xl border border-white/[0.1] bg-[#070B14]/80 px-4 py-2.5 text-xs font-mono text-[#F8FAFC] focus:border-emerald-400/60 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-5 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 transition-colors cursor-pointer"
            >
              Save Address
            </button>
          </form>
        </section>
      </div>

      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-[#F8FAFC]">contracts/FreelanceEscrow.sol</h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Solidity ^0.8.24 · Checks-Effects-Interactions · Arbiter-gated release and refund
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy('sol')}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#F8FAFC] hover:border-emerald-400/35 cursor-pointer"
            >
              {copiedBlock === 'sol' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2.2} />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.8} />
                  Copy Solidity
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleCopy('abi')}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-emerald-400/35 cursor-pointer"
            >
              {copiedBlock === 'abi' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2.2} />
                  Copied ABI
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.8} />
                  Copy ABI
                </>
              )}
            </button>
          </div>
        </div>
        <pre className="overflow-x-auto rounded-xl border border-white/[0.06] bg-[#070B14] p-5 font-mono text-[11px] leading-relaxed text-emerald-100/90 max-h-[480px]">
          {FREELANCE_ESCROW_SOLIDITY}
        </pre>
      </section>

      <section className="glass-card rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#F8FAFC]">
            Server-side Primus zkTLS Integration
          </h2>
          <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
            Our backend route <code className="font-mono text-emerald-200">/api/verify</code> executes{' '}
            <code className="font-mono text-emerald-200">@primuslabs/zktls-core-sdk</code> using
            server-only <code className="font-mono">PRIMUS_APP_ID</code> and{' '}
            <code className="font-mono">PRIMUS_APP_SECRET</code> environment variables.
          </p>
        </div>
        <pre className="overflow-x-auto rounded-xl border border-white/[0.06] bg-[#070B14] p-4 font-mono text-[11px] leading-relaxed text-emerald-200/90">
{`import { PrimusCoreTLS } from '@primuslabs/zktls-core-sdk';

const primus = new PrimusCoreTLS();
await primus.init(process.env.PRIMUS_APP_ID, process.env.PRIMUS_APP_SECRET, 'auto');

const attRequest = primus.generateRequestParams(
  { url: deliverableUrl, method: 'GET', header: {}, body: '' },
  [{ keyName: 'evidence', parsePath: predicate.parsePath, parseType: 'string' }],
  freelancerAddress
);

const signedRequest = await primus.sign(attRequest.toJsonString());
const signedAttestation = await primus.startAttestation(signedRequest, 25000);
const isValid = primus.verifyAttestation(signedAttestation);`}
        </pre>
      </section>
    </div>
  );
}
