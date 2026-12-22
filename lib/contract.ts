export const BNB_TESTNET_CONFIG = {
  chainId: '0x61',
  chainIdDecimal: 97,
  chainName: 'BNB Smart Chain Testnet',
  nativeCurrency: {
    name: 'Test BNB',
    symbol: 'tBNB',
    decimals: 18,
  },
  rpcUrls: ['https://data-seed-prebsc-1-s1.binance.org:8545/'],
  blockExplorerUrls: ['https://testnet.bscscan.com'],
  faucetUrl: 'https://www.bnbchain.org/en/testnet-faucet',
} as const;

export const FREELANCE_ESCROW_SOLIDITY = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title FreelanceEscrow
 * @notice Lightweight milestone escrow on BNB Chain Testnet settled by a
 *         Primus zkTLS attestation arbiter.
 */
contract FreelanceEscrow {
    enum Status {
        Funded,
        Submitted,
        Released,
        Refunded,
        Disputed
    }

    struct Escrow {
        uint256 id;
        address client;
        address freelancer;
        uint256 amount;
        string deliverableDomain;
        string predicate;
        bytes32 proofHash;
        Status status;
        uint256 createdAt;
    }

    address public immutable arbiter;
    uint256 public nextEscrowId = 1;
    mapping(uint256 => Escrow) public escrows;

    event EscrowCreated(
        uint256 indexed escrowId,
        address indexed client,
        address indexed freelancer,
        uint256 amount,
        string predicate
    );
    event DeliverableSubmitted(uint256 indexed escrowId, string deliverableDomain);
    event FundsReleased(uint256 indexed escrowId, address indexed freelancer, uint256 amount, bytes32 proofHash);
    event EscrowRefunded(uint256 indexed escrowId, address indexed client, uint256 amount);
    event DisputeRaised(uint256 indexed escrowId, address indexed raisedBy);

    error Unauthorized();
    error InvalidAmount();
    error InvalidAddress();
    error InvalidState();
    error TransferFailed();

    modifier onlyArbiter() {
        if (msg.sender != arbiter) revert Unauthorized();
        _;
    }

    constructor(address _arbiter) {
        if (_arbiter == address(0)) revert InvalidAddress();
        arbiter = _arbiter;
    }

    function createEscrow(
        address freelancer,
        string calldata deliverableDomain,
        string calldata predicate
    ) external payable returns (uint256 escrowId) {
        if (msg.value == 0) revert InvalidAmount();
        if (freelancer == address(0) || freelancer == msg.sender) revert InvalidAddress();

        escrowId = nextEscrowId++;
        escrows[escrowId] = Escrow({
            id: escrowId,
            client: msg.sender,
            freelancer: freelancer,
            amount: msg.value,
            deliverableDomain: deliverableDomain,
            predicate: predicate,
            proofHash: bytes32(0),
            status: Status.Funded,
            createdAt: block.timestamp
        });

        emit EscrowCreated(escrowId, msg.sender, freelancer, msg.value, predicate);
    }

    function submitDeliverable(uint256 escrowId, string calldata deliverableDomain) external {
        Escrow storage e = escrows[escrowId];
        if (e.id == 0) revert InvalidState();
        if (msg.sender != e.freelancer) revert Unauthorized();
        if (e.status != Status.Funded && e.status != Status.Disputed) revert InvalidState();

        e.deliverableDomain = deliverableDomain;
        e.status = Status.Submitted;

        emit DeliverableSubmitted(escrowId, deliverableDomain);
    }

    function releaseFunds(uint256 escrowId, bytes32 proofHash) external onlyArbiter {
        Escrow storage e = escrows[escrowId];
        if (e.id == 0) revert InvalidState();
        if (e.status != Status.Funded && e.status != Status.Submitted && e.status != Status.Disputed) {
            revert InvalidState();
        }

        // Checks-Effects-Interactions
        uint256 payout = e.amount;
        e.amount = 0;
        e.proofHash = proofHash;
        e.status = Status.Released;

        (bool ok, ) = payable(e.freelancer).call{value: payout}("");
        if (!ok) revert TransferFailed();

        emit FundsReleased(escrowId, e.freelancer, payout, proofHash);
    }

    function refundEscrow(uint256 escrowId) external onlyArbiter {
        Escrow storage e = escrows[escrowId];
        if (e.id == 0) revert InvalidState();
        if (e.status != Status.Funded && e.status != Status.Submitted && e.status != Status.Disputed) {
            revert InvalidState();
        }

        uint256 refundAmount = e.amount;
        e.amount = 0;
        e.status = Status.Refunded;

        (bool ok, ) = payable(e.client).call{value: refundAmount}("");
        if (!ok) revert TransferFailed();

        emit EscrowRefunded(escrowId, e.client, refundAmount);
    }

    function raiseDispute(uint256 escrowId) external {
        Escrow storage e = escrows[escrowId];
        if (e.id == 0) revert InvalidState();
        if (msg.sender != e.client && msg.sender != e.freelancer) revert Unauthorized();
        if (e.status != Status.Funded && e.status != Status.Submitted) revert InvalidState();

        e.status = Status.Disputed;
        emit DisputeRaised(escrowId, msg.sender);
    }
}
`;

export const FREELANCE_ESCROW_ABI = [
  {
    inputs: [{ internalType: 'address', name: '_arbiter', type: 'address' }],
    stateMutability: 'nonpayable',
    type: 'constructor',
  },
  {
    inputs: [
      { internalType: 'address', name: 'freelancer', type: 'address' },
      { internalType: 'string', name: 'deliverableDomain', type: 'string' },
      { internalType: 'string', name: 'predicate', type: 'string' },
    ],
    name: 'createEscrow',
    outputs: [{ internalType: 'uint256', name: 'escrowId', type: 'uint256' }],
    stateMutability: 'payable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'uint256', name: 'escrowId', type: 'uint256' },
      { internalType: 'string', name: 'deliverableDomain', type: 'string' },
    ],
    name: 'submitDeliverable',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'uint256', name: 'escrowId', type: 'uint256' },
      { internalType: 'bytes32', name: 'proofHash', type: 'bytes32' },
    ],
    name: 'releaseFunds',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'uint256', name: 'escrowId', type: 'uint256' }],
    name: 'refundEscrow',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'uint256', name: 'escrowId', type: 'uint256' }],
    name: 'raiseDispute',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const;

export function isValidEvmAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address.trim());
}

export function truncateAddress(address: string, chars = 4): string {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

export function truncateHash(hash: string, start = 8, end = 6): string {
  if (!hash || hash.length <= start + end + 3) return hash;
  return `${hash.slice(0, start)}...${hash.slice(-end)}`;
}

export function extractDomainAndRedactedPath(rawUrl: string): {
  domain: string;
  redactedPath: string;
} {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.pathname.startsWith('/api/demo-deliverable/')) {
      return {
        domain: 'api.github.com (demo fixture)',
        redactedPath: parsed.pathname,
      };
    }
    const segments = parsed.pathname.split('/').filter(Boolean);
    const redactedPath =
      segments.length <= 2
        ? `/${segments.join('/')}`
        : `/${segments[0]}/${segments[1]}/[redacted]`;
    return {
      domain: parsed.hostname,
      redactedPath,
    };
  } catch {
    if (rawUrl.startsWith('/api/demo-deliverable/')) {
      const slug = rawUrl.replace('/api/demo-deliverable/', '');
      if (slug.startsWith('figma')) {
        return { domain: 'api.figma.com (demo fixture)', redactedPath: `/v1/files/[redacted]` };
      }
      if (slug.startsWith('notion')) {
        return { domain: 'notion.so (demo fixture)', redactedPath: `/milestone/[redacted]` };
      }
      return { domain: 'api.github.com (demo fixture)', redactedPath: `/repos/[redacted]/pulls` };
    }
    return { domain: 'unknown-source', redactedPath: '/[redacted]' };
  }
}

export function amountToWeiHex(amountBnb: string): string {
  const numeric = Number(amountBnb);
  if (!Number.isFinite(numeric) || numeric <= 0) return '0x0';
  const [wholePart, fracPart = ''] = amountBnb.trim().split('.');
  const paddedFrac = (fracPart + '0'.repeat(18)).slice(0, 18);
  const wei = BigInt(wholePart || '0') * BigInt('1000000000000000000') + BigInt(paddedFrac);
  return '0x' + wei.toString(16);
}

export function generateDeterministicTxHash(seed: string): string {
  // Non-cryptographic visual hash for demo mode transaction references only
  let h1 = 0xdeadbeef ^ seed.length;
  let h2 = 0x41c6ce57 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const seg = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return `0x${seg(h1)}${seg(h2)}${seg(h1 ^ 0x9e3779b9)}${seg(h2 ^ 0x85ebca6b)}${seg(h1 + h2)}${seg(Math.imul(h1, 31))}${seg(Math.imul(h2, 17))}${seg(h1 ^ h2)}`;
}

export function getBscTestnetTxUrl(txHash: string): string {
  return `${BNB_TESTNET_CONFIG.blockExplorerUrls[0]}/tx/${txHash}`;
}

export function getBscTestnetAddressUrl(address: string): string {
  return `${BNB_TESTNET_CONFIG.blockExplorerUrls[0]}/address/${address}`;
}

export function isSafeHttpUrl(url: string): boolean {
  if (url.startsWith('/api/demo-deliverable/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
