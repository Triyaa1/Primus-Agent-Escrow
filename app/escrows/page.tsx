import { EscrowDashboard } from '@/components/escrow-dashboard';

export default function EscrowsPage() {
  return (
    <EscrowDashboard
      eyebrow="Escrow Workbench · BNB Chain Testnet (0x61)"
      title="Active & Settled Escrows"
      subtitle="Manage client locks, freelancer submissions, and automated zkTLS verification outcomes in one workspace."
    />
  );
}
