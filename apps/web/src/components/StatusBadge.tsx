import {
  CheckCircle2,
  ChefHat,
  Clock,
  Lock,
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
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
        isAvailable
          ? 'border-[var(--color-olive-bay-border)] bg-[var(--color-olive-bay-bg)] text-[var(--color-olive-bay-fg)]'
          : 'border-[var(--color-warm-clay-border)] bg-[var(--color-warm-clay-bg)] text-[var(--color-warm-clay-fg)]'
      }`}
    >
      {isAvailable ? (
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{TABLE_STATUS_LABELS[status]}</span>
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const config = {
    new: {
      classes:
        'border-[var(--color-terracotta-border)] bg-[var(--color-terracotta-blush)] text-[var(--color-terracotta-ink)]',
      Icon: Clock,
    },
    preparing: {
      classes:
        'border-[var(--color-sun-ochre-border)] bg-[var(--color-sun-ochre-bg)] text-[var(--color-sun-ochre-fg)]',
      Icon: ChefHat,
    },
    delivered: {
      classes:
        'border-[var(--color-olive-bay-border)] bg-[var(--color-olive-bay-bg)] text-[var(--color-olive-bay-fg)]',
      Icon: CheckCircle2,
    },
  }[status];

  const Icon = config.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${config.classes}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{ORDER_STATUS_LABELS[status]}</span>
    </span>
  );
}
