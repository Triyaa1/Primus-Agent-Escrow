// SPDX-License-Identifier: MIT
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
