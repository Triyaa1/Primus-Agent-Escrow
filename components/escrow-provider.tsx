'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  amountToWeiHex,
  BNB_TESTNET_CONFIG,
  extractDomainAndRedactedPath,
  generateDeterministicTxHash,
  truncateAddress,
} from '@/lib/contract';
import { DEMO_CLIENT_ADDRESS, SEED_AUDIT_EVENTS, SEED_ESCROWS } from '@/lib/seed-data';
import type {
  AuditAction,
  AuditEvent,
  EscrowRecord,
  ExecutionMode,
  MilestonePredicate,
  VerificationRecord,
  WalletState,
} from '@/lib/types';

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] | Record<string, unknown> }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

const STORAGE_KEYS = {
  escrows: 'agent_escrow_records_v1',
  audit: 'agent_escrow_audit_v1',
  mode: 'agent_escrow_mode_v1',
  contract: 'agent_escrow_contract_v1',
};

interface CreateEscrowInput {
  title: string;
  description: string;
  freelancerAddress: string;
  amountBnb: string;
  deliverableUrl: string;
  predicate: MilestonePredicate;
}

interface EscrowContextValue {
  hydrated: boolean;
  escrows: EscrowRecord[];
  auditEvents: AuditEvent[];
  executionMode: ExecutionMode;
  setExecutionMode: (mode: ExecutionMode) => void;
  contractAddress: string;
  setContractAddress: (address: string) => void;
  wallet: WalletState;
  isBnbTestnet: boolean;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  switchToBnbTestnet: () => Promise<boolean>;
  createEscrow: (input: CreateEscrowInput) => Promise<EscrowRecord>;
  submitDeliverable: (escrowId: string, deliverableUrl: string) => void;
  verifyEscrow: (escrowId: string) => Promise<VerificationRecord>;
  runIndependentVerify: (escrowId: string) => Promise<NonNullable<VerificationRecord['independentCheck']>>;
  raiseDispute: (escrowId: string, reason: string) => void;
  refundEscrow: (escrowId: string) => void;
  resetDemoData: () => void;
  getEscrowById: (id: string) => EscrowRecord | undefined;
}

const EscrowContext = createContext<EscrowContextValue | null>(null);

function makeEventId(): string {
  return `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function EscrowProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [escrows, setEscrows] = useState<EscrowRecord[]>(SEED_ESCROWS);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>(SEED_AUDIT_EVENTS);
  const [executionMode, setExecutionModeState] = useState<ExecutionMode>('demo');
  const [contractAddress, setContractAddressState] = useState<string>(
    process.env.NEXT_PUBLIC_ESCROW_CONTRACT_ADDRESS || '',
  );

  const [wallet, setWallet] = useState<WalletState>({
    address: null,
    chainId: null,
    isConnecting: false,
    error: null,
    hasProvider: false,
  });

  // Hydrate persisted state from localStorage safely after mount
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const savedEscrows = window.localStorage.getItem(STORAGE_KEYS.escrows);
        const savedAudit = window.localStorage.getItem(STORAGE_KEYS.audit);
        const savedMode = window.localStorage.getItem(STORAGE_KEYS.mode);
        const savedContract = window.localStorage.getItem(STORAGE_KEYS.contract);

        if (savedEscrows) {
          const parsed = JSON.parse(savedEscrows) as EscrowRecord[];
          if (Array.isArray(parsed)) setEscrows(parsed);
        }
        if (savedAudit) {
          const parsed = JSON.parse(savedAudit) as AuditEvent[];
          if (Array.isArray(parsed)) setAuditEvents(parsed);
        }
        if (savedMode === 'live' || savedMode === 'demo') {
          setExecutionModeState(savedMode);
        }
        if (savedContract !== null && savedContract.trim()) {
          setContractAddressState(savedContract.trim());
        }
      } catch {
        // Retain seeded state if localStorage is unavailable or corrupted
      }

      const hasProvider = typeof window !== 'undefined' && Boolean(window.ethereum);
      setWallet((prev) => ({ ...prev, hasProvider }));
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist updates to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.escrows, JSON.stringify(escrows));
    } catch {
      // Ignore quota errors
    }
  }, [escrows, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.audit, JSON.stringify(auditEvents));
    } catch {
      // Ignore quota errors
    }
  }, [auditEvents, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.mode, executionMode);
    } catch {
      // Ignore quota errors
    }
  }, [executionMode, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.contract, contractAddress);
    } catch {
      // Ignore quota errors
    }
  }, [contractAddress, hydrated]);

  // Listen to EIP-1193 account / chain changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.ethereum) return;
    const provider = window.ethereum;

    const handleAccountsChanged = (accounts: unknown) => {
      if (Array.isArray(accounts) && typeof accounts[0] === 'string') {
        setWallet((prev) => ({ ...prev, address: accounts[0] as string, error: null }));
      } else {
        setWallet((prev) => ({ ...prev, address: null }));
      }
    };

    const handleChainChanged = (chainId: unknown) => {
      if (typeof chainId === 'string') {
        setWallet((prev) => ({ ...prev, chainId: chainId.toLowerCase(), error: null }));
      }
    };

    provider.request({ method: 'eth_accounts' })
      .then((accounts) => {
        if (Array.isArray(accounts) && typeof accounts[0] === 'string') {
          setWallet((prev) => ({ ...prev, address: accounts[0] as string, hasProvider: true }));
        }
      })
      .catch(() => undefined);

    provider.request({ method: 'eth_chainId' })
      .then((chainId) => {
        if (typeof chainId === 'string') {
          setWallet((prev) => ({ ...prev, chainId: chainId.toLowerCase(), hasProvider: true }));
        }
      })
      .catch(() => undefined);

    provider.on?.('accountsChanged', handleAccountsChanged);
    provider.on?.('chainChanged', handleChainChanged);

    return () => {
      provider.removeListener?.('accountsChanged', handleAccountsChanged);
      provider.removeListener?.('chainChanged', handleChainChanged);
    };
  }, []);

  const appendAudit = useCallback(
    (entry: {
      escrowId: string;
      escrowTitle: string;
      action: AuditAction;
      actor: string;
      summary: string;
      txHash?: string;
      proofHash?: string;
    }) => {
      const event: AuditEvent = {
        id: makeEventId(),
        timestamp: new Date().toISOString(),
        ...entry,
      };
      setAuditEvents((prev) => [event, ...prev]);
    },
    [],
  );

  const switchToBnbTestnet = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !window.ethereum) {
      setWallet((prev) => ({
        ...prev,
        error: 'MetaMask or an EIP-1193 wallet was not detected. Continue in Demo Mode or install MetaMask.',
      }));
      return false;
    }

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: BNB_TESTNET_CONFIG.chainId }],
      });
      setWallet((prev) => ({ ...prev, chainId: BNB_TESTNET_CONFIG.chainId, error: null }));
      return true;
    } catch (err) {
      const switchError = err as { code?: number; message?: string };
      if (switchError?.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: BNB_TESTNET_CONFIG.chainId,
                chainName: BNB_TESTNET_CONFIG.chainName,
                nativeCurrency: BNB_TESTNET_CONFIG.nativeCurrency,
                rpcUrls: [...BNB_TESTNET_CONFIG.rpcUrls],
                blockExplorerUrls: [...BNB_TESTNET_CONFIG.blockExplorerUrls],
              },
            ],
          });
          setWallet((prev) => ({ ...prev, chainId: BNB_TESTNET_CONFIG.chainId, error: null }));
          return true;
        } catch (addErr) {
          const message =
            addErr instanceof Error ? addErr.message : 'Unable to add BNB Chain Testnet to wallet.';
          setWallet((prev) => ({ ...prev, error: message }));
          return false;
        }
      }
      setWallet((prev) => ({
        ...prev,
        error: switchError?.message || 'Network switch was cancelled.',
      }));
      return false;
    }
  }, []);

  const connectWallet = useCallback(async () => {
    if (typeof window === 'undefined' || !window.ethereum) {
      setWallet((prev) => ({
        ...prev,
        hasProvider: false,
        error: 'No browser wallet detected. You can run every workflow in Demo Mode without MetaMask.',
      }));
      return;
    }

    setWallet((prev) => ({ ...prev, isConnecting: true, error: null, hasProvider: true }));
    try {
      const accounts = (await window.ethereum.request({
        method: 'eth_requestAccounts',
      })) as string[];
      const address = accounts?.[0] || null;
      const chainId = (await window.ethereum.request({
        method: 'eth_chainId',
      })) as string;

      setWallet({
        address,
        chainId: chainId ? chainId.toLowerCase() : null,
        isConnecting: false,
        error: null,
        hasProvider: true,
      });

      if (chainId && chainId.toLowerCase() !== BNB_TESTNET_CONFIG.chainId) {
        await switchToBnbTestnet();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Wallet connection was rejected.';
      setWallet((prev) => ({ ...prev, isConnecting: false, error: message }));
    }
  }, [switchToBnbTestnet]);

  const disconnectWallet = useCallback(() => {
    setWallet((prev) => ({ ...prev, address: null, error: null }));
  }, []);

  const setExecutionMode = useCallback((mode: ExecutionMode) => {
    setExecutionModeState(mode);
  }, []);

  const setContractAddress = useCallback((address: string) => {
    setContractAddressState(address.trim());
  }, []);

  const createEscrow = useCallback(
    async (input: CreateEscrowInput): Promise<EscrowRecord> => {
      const now = new Date().toISOString();
      const nextNumeric = escrows.length + 2041;
      const id = `ESC-${nextNumeric}`;
      const { domain } = extractDomainAndRedactedPath(input.deliverableUrl);
      const clientAddress = wallet.address || DEMO_CLIENT_ADDRESS;

      let lockTxHash = generateDeterministicTxHash(`${id}:${clientAddress}:${input.amountBnb}:${now}`);
      let actualMode: ExecutionMode = executionMode;

      if (executionMode === 'live') {
        if (!window.ethereum || !wallet.address) {
          throw new Error('Connect MetaMask before creating a live BNB Chain Testnet escrow.');
        }
        const onBnb =
          wallet.chainId?.toLowerCase() === BNB_TESTNET_CONFIG.chainId || (await switchToBnbTestnet());
        if (!onBnb) {
          throw new Error('Please switch your wallet to BNB Chain Testnet (chainId 0x61).');
        }
        if (!contractAddress || !/^0x[a-fA-F0-9]{40}$/.test(contractAddress)) {
          throw new Error(
            'Set a deployed FreelanceEscrow.sol contract address on the Contract page before sending live transactions.',
          );
        }

        // Send testnet tBNB value to the escrow contract on BNB Chain Testnet (0x61)
        const txHash = (await window.ethereum.request({
          method: 'eth_sendTransaction',
          params: [
            {
              from: wallet.address,
              to: contractAddress,
              value: amountToWeiHex(input.amountBnb),
            },
          ],
        })) as string;
        lockTxHash = txHash;
        actualMode = 'live';
      }

      const newRecord: EscrowRecord = {
        id,
        onChainId: nextNumeric - 2000,
        title: input.title.trim(),
        description: input.description.trim(),
        clientAddress,
        freelancerAddress: input.freelancerAddress.trim(),
        amountBnb: input.amountBnb.trim(),
        tokenSymbol: 'tBNB',
        chainId: '0x61',
        mode: actualMode,
        status: 'funded',
        deliverableUrl: input.deliverableUrl.trim(),
        deliverableDomain: domain,
        predicate: input.predicate,
        createdAt: now,
        updatedAt: now,
        lockTxHash,
        contractAddress: actualMode === 'live' ? contractAddress : undefined,
      };

      setEscrows((prev) => [newRecord, ...prev]);
      appendAudit({
        escrowId: id,
        escrowTitle: newRecord.title,
        action: 'escrow_created',
        actor: truncateAddress(clientAddress),
        summary: `Locked ${newRecord.amountBnb} tBNB (${actualMode === 'live' ? 'BNB Testnet live' : 'demo mode'}) with predicate "${newRecord.predicate.label}".`,
        txHash: lockTxHash,
      });

      return newRecord;
    },
    [appendAudit, contractAddress, escrows.length, executionMode, switchToBnbTestnet, wallet.address, wallet.chainId],
  );

  const submitDeliverable = useCallback(
    (escrowId: string, deliverableUrl: string) => {
      const now = new Date().toISOString();
      const { domain } = extractDomainAndRedactedPath(deliverableUrl);
      let targetTitle = escrowId;
      let actor = 'Freelancer';

      setEscrows((prev) =>
        prev.map((item) => {
          if (item.id !== escrowId) return item;
          targetTitle = item.title;
          actor = truncateAddress(wallet.address || item.freelancerAddress);
          return {
            ...item,
            deliverableUrl: deliverableUrl.trim(),
            deliverableDomain: domain,
            status: 'ready_for_verification',
            submittedAt: now,
            updatedAt: now,
            disputeReason: undefined,
          };
        }),
      );

      appendAudit({
        escrowId,
        escrowTitle: targetTitle,
        action: 'deliverable_submitted',
        actor,
        summary: `Marked deliverable ready for verification on ${domain}.`,
      });
    },
    [appendAudit, wallet.address],
  );

  const verifyEscrow = useCallback(
    async (escrowId: string): Promise<VerificationRecord> => {
      const target = escrows.find((e) => e.id === escrowId);
      if (!target) {
        throw new Error(`Escrow ${escrowId} not found.`);
      }

      setEscrows((prev) =>
        prev.map((item) => (item.id === escrowId ? { ...item, status: 'verifying' } : item)),
      );

      try {
        const res = await fetch('/api/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            escrowId: target.id,
            deliverableUrl: target.deliverableUrl,
            freelancerAddress: target.freelancerAddress,
            predicate: target.predicate,
          }),
        });

        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload?.error || 'Deliverable verification failed.');
        }

        const record = payload as VerificationRecord;
        const settledAt = new Date().toISOString();
        const settlementTxHash = record.predicateMatched
          ? generateDeterministicTxHash(`release:${target.id}:${record.proofHash}`)
          : undefined;

        setEscrows((prev) =>
          prev.map((item) =>
            item.id === escrowId
              ? {
                  ...item,
                  status: record.predicateMatched ? 'released' : 'mismatch',
                  updatedAt: settledAt,
                  settledAt: record.predicateMatched ? settledAt : item.settledAt,
                  settlementTxHash: settlementTxHash ?? item.settlementTxHash,
                  deliverableDomain: record.attestation.deliverableDomain,
                  verification: record,
                }
              : item,
          ),
        );

        appendAudit({
          escrowId: target.id,
          escrowTitle: target.title,
          action: record.predicateMatched ? 'verification_passed' : 'verification_mismatch',
          actor: 'AI Escrow Arbiter',
          summary: record.reason,
          proofHash: record.proofHash,
        });

        if (record.predicateMatched && settlementTxHash) {
          appendAudit({
            escrowId: target.id,
            escrowTitle: target.title,
            action: 'funds_released',
            actor: 'FreelanceEscrow.sol',
            summary: `Released ${target.amountBnb} tBNB to ${truncateAddress(target.freelancerAddress)} after attestation check.`,
            txHash: settlementTxHash,
            proofHash: record.proofHash,
          });
        }

        return record;
      } catch (err) {
        setEscrows((prev) =>
          prev.map((item) =>
            item.id === escrowId
              ? { ...item, status: target.submittedAt ? 'ready_for_verification' : 'funded' }
              : item,
          ),
        );
        throw err;
      }
    },
    [appendAudit, escrows],
  );

  const runIndependentVerify = useCallback(
    async (escrowId: string) => {
      const target = escrows.find((e) => e.id === escrowId);
      if (!target?.verification?.attestation) {
        throw new Error('No attestation envelope available for independent verification.');
      }

      const res = await fetch('/api/verify/independent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attestation: target.verification.attestation }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Independent verification request failed.');
      }

      const result = data as NonNullable<VerificationRecord['independentCheck']>;
      setEscrows((prev) =>
        prev.map((item) => {
          if (item.id !== escrowId || !item.verification) return item;
          return {
            ...item,
            verification: {
              ...item.verification,
              independentCheck: result,
            },
          };
        }),
      );

      appendAudit({
        escrowId: target.id,
        escrowTitle: target.title,
        action: 'independent_verify',
        actor: wallet.address ? truncateAddress(wallet.address) : 'Independent Verifier',
        summary: result.valid
          ? `Independent check confirmed proof integrity (${result.modeVerified}).`
          : `Independent check flagged an integrity issue: ${result.details}`,
        proofHash: target.verification.proofHash,
      });

      return result;
    },
    [appendAudit, escrows, wallet.address],
  );

  const raiseDispute = useCallback(
    (escrowId: string, reason: string) => {
      const now = new Date().toISOString();
      let title = escrowId;
      setEscrows((prev) =>
        prev.map((item) => {
          if (item.id !== escrowId) return item;
          title = item.title;
          return {
            ...item,
            status: 'disputed',
            disputeReason: reason.trim() || 'Deliverable criteria disputed pending manual review.',
            updatedAt: now,
          };
        }),
      );
      appendAudit({
        escrowId,
        escrowTitle: title,
        action: 'dispute_raised',
        actor: wallet.address ? truncateAddress(wallet.address) : 'Escrow Participant',
        summary: reason.trim() || 'Raised dispute for arbiter review.',
      });
    },
    [appendAudit, wallet.address],
  );

  const refundEscrow = useCallback(
    (escrowId: string) => {
      const now = new Date().toISOString();
      const refundTxHash = generateDeterministicTxHash(`refund:${escrowId}:${now}`);
      let title = escrowId;
      let amount = '0';
      let client = '';

      setEscrows((prev) =>
        prev.map((item) => {
          if (item.id !== escrowId) return item;
          title = item.title;
          amount = item.amountBnb;
          client = item.clientAddress;
          return {
            ...item,
            status: 'refunded',
            updatedAt: now,
            settledAt: now,
            settlementTxHash: refundTxHash,
          };
        }),
      );

      appendAudit({
        escrowId,
        escrowTitle: title,
        action: 'escrow_refunded',
        actor: 'AI Escrow Arbiter',
        summary: `Refunded ${amount} tBNB back to client ${truncateAddress(client)}.`,
        txHash: refundTxHash,
      });
    },
    [appendAudit],
  );

  const resetDemoData = useCallback(() => {
    setEscrows(SEED_ESCROWS);
    setAuditEvents(SEED_AUDIT_EVENTS);
    setExecutionModeState('demo');
  }, []);

  const getEscrowById = useCallback(
    (id: string) => escrows.find((e) => e.id === id),
    [escrows],
  );

  const isBnbTestnet = wallet.chainId?.toLowerCase() === BNB_TESTNET_CONFIG.chainId;

  const value = useMemo<EscrowContextValue>(
    () => ({
      hydrated,
      escrows,
      auditEvents,
      executionMode,
      setExecutionMode,
      contractAddress,
      setContractAddress,
      wallet,
      isBnbTestnet,
      connectWallet,
      disconnectWallet,
      switchToBnbTestnet,
      createEscrow,
      submitDeliverable,
      verifyEscrow,
      runIndependentVerify,
      raiseDispute,
      refundEscrow,
      resetDemoData,
      getEscrowById,
    }),
    [
      hydrated,
      escrows,
      auditEvents,
      executionMode,
      setExecutionMode,
      contractAddress,
      setContractAddress,
      wallet,
      isBnbTestnet,
      connectWallet,
      disconnectWallet,
      switchToBnbTestnet,
      createEscrow,
      submitDeliverable,
      verifyEscrow,
      runIndependentVerify,
      raiseDispute,
      refundEscrow,
      resetDemoData,
      getEscrowById,
    ],
  );

  return <EscrowContext.Provider value={value}>{children}</EscrowContext.Provider>;
}

export function useEscrow(): EscrowContextValue {
  const ctx = useContext(EscrowContext);
  if (!ctx) {
    throw new Error('useEscrow must be used inside EscrowProvider.');
  }
  return ctx;
}
