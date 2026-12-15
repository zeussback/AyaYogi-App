import {
  CheckCircle2,
  ChefHat,
  Clock,
  Lock,
  Sparkles,
} from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  TABLE_STATUS_LABELS,
  type OrderStatus,
  type TableStatus,
} from '@ayayogi/shared';

export function TableStatusBadge({ status }: { status: TableStatus }) {
  const isAvailable = status === 'available';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        isAvailable
          ? 'bg-[var(--status-available-bg)] text-[var(--status-available-fg)]'
          : 'bg-[var(--status-occupied-bg)] text-[var(--status-occupied-fg)]'
      }`}
    >
      {isAvailable ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : (
        <Lock className="h-3.5 w-3.5" />
      )}
      {TABLE_STATUS_LABELS[status]}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const config = {
    new: {
      classes: 'border-[#f0c7b9] bg-[#fdf1ed] text-[#9b3519]',
      Icon: Sparkles,
    },
    preparing: {
      classes: 'border-[#ecd7a4] bg-[#fcf6e5] text-[#7a5409]',
      Icon: ChefHat,
    },
    delivered: {
      classes: 'border-[#b9dfc9] bg-[#e7f6ee] text-[#12613a]',
      Icon: Clock,
    },
  }[status];

  const Icon = config.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${config.classes}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}
