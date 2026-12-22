import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type { EscrowStatus } from '@/lib/types';

const STATUS_META: Record<
  EscrowStatus,
  {
    label: string;
    classes: string;
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }
> = {
  funded: {
    label: 'Funded',
    classes: 'border-sky-400/25 bg-sky-500/10 text-sky-300',
    Icon: Clock,
  },
  ready_for_verification: {
    label: 'Submitted',
    classes: 'border-amber-400/30 bg-amber-500/10 text-amber-300',
    Icon: AlertTriangle,
  },
  verifying: {
    label: 'Verifying',
    classes: 'border-teal-400/35 bg-teal-500/10 text-teal-300',
    Icon: Loader2,
  },
  released: {
    label: 'Released',
    classes: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300',
    Icon: CheckCircle2,
  },
  mismatch: {
    label: 'Mismatch',
    classes: 'border-red-400/35 bg-red-500/12 text-red-300',
    Icon: XCircle,
  },
  disputed: {
    label: 'Disputed',
    classes: 'border-orange-400/35 bg-orange-500/12 text-orange-300',
    Icon: ShieldAlert,
  },
  refunded: {
    label: 'Refunded',
    classes: 'border-slate-400/25 bg-slate-500/12 text-slate-300',
    Icon: RotateCcw,
  },
};

export function StatusLabel({ status }: { status: EscrowStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${meta.classes}`}
    >
      <Icon
        className={`h-3 w-3 shrink-0 ${status === 'verifying' ? 'animate-spin' : ''}`}
        strokeWidth={1.9}
      />
      {meta.label}
    </span>
  );
}
