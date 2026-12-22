export type EscrowStatus =
  | 'funded'
  | 'ready_for_verification'
  | 'verifying'
  | 'released'
  | 'mismatch'
  | 'disputed'
  | 'refunded';

export type ExecutionMode = 'demo' | 'live';

export type PredicateType =
  | 'json_equals'
  | 'json_gte'
  | 'json_contains'
  | 'text_contains'
  | 'ai_criteria';

export interface MilestonePredicate {
  type: PredicateType;
  label: string;
  parsePath: string;
  parseType: 'json' | 'text';
  expectedValue: string;
  hideRawResponse: boolean;
}

export interface AttestationEnvelope {
  attestationId: string;
  protocol: 'primus-zktls-core-sdk' | 'primus-zktls-simulated-envelope';
  mode: 'primus-live' | 'cryptographic-simulation';
  escrowId: string;
  deliverableDomain: string;
  redactedPath: string;
  parsePath: string;
  parseType: 'json' | 'text';
  predicateLabel: string;
  predicateMatched: boolean;
  observedSummary: string;
  timestamp: string;
  responseDigest: string;
  proofHash: string;
  signature: string;
  sdkVerificationValid: boolean;
  signedAttestation?: Record<string, unknown>;
}

export interface VerificationRecord {
  verifiedAt: string;
  predicateMatched: boolean;
  reason: string;
  arbiterSummary: string;
  usedGeminiArbiter: boolean;
  proofHash: string;
  attestation: AttestationEnvelope;
  independentCheck?: {
    checkedAt: string;
    valid: boolean;
    digestMatches: boolean;
    signatureValid: boolean;
    modeVerified: string;
    details: string;
  };
}

export interface EscrowRecord {
  id: string;
  onChainId?: number;
  title: string;
  description: string;
  clientAddress: string;
  freelancerAddress: string;
  amountBnb: string;
  tokenSymbol: 'tBNB';
  chainId: '0x61';
  mode: ExecutionMode;
  status: EscrowStatus;
  deliverableUrl: string;
  deliverableDomain: string;
  predicate: MilestonePredicate;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  settledAt?: string;
  lockTxHash: string;
  settlementTxHash?: string;
  contractAddress?: string;
  verification?: VerificationRecord;
  disputeReason?: string;
}

export type AuditAction =
  | 'escrow_created'
  | 'deliverable_submitted'
  | 'verification_passed'
  | 'verification_mismatch'
  | 'funds_released'
  | 'escrow_refunded'
  | 'dispute_raised'
  | 'independent_verify';

export interface AuditEvent {
  id: string;
  escrowId: string;
  escrowTitle: string;
  action: AuditAction;
  actor: string;
  timestamp: string;
  summary: string;
  txHash?: string;
  proofHash?: string;
}

export interface WalletState {
  address: string | null;
  chainId: string | null;
  isConnecting: boolean;
  error: string | null;
  hasProvider: boolean;
}
