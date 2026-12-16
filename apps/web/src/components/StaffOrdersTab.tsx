import { Check, ChefHat } from 'lucide-react';
import { useState } from 'react';
import {
  canTransitionOrderStatus,
  formatKurus,
  ORDER_STATUS_LABELS,
  type OrderDto,
  type OrderStatus,
  type StaffRole,
} from '@ayayogi/shared';
import {
  formatElapsedAgoTR,
  formatTimeTR,
  getElapsedMinutes,
} from '../utils/time';

type OrderFilter = 'active' | OrderStatus;

interface StaffOrdersTabProps {
  orders: OrderDto[];
  role: StaffRole;
  nowMs: number;
  highlightedTableId: string | null;
  updatingOrderId: string | null;
  onUpdateStatus: (orderId: string, nextStatus: 'preparing' | 'delivered') => void;
}

export function StaffOrdersTab({
  orders,
  role,
  nowMs,
  highlightedTableId,
  updatingOrderId,
  onUpdateStatus,
}: StaffOrdersTabProps) {
  const [filter, setFilter] = useState<OrderFilter>('active');

  const counts = {
    active: orders.filter((o) => o.status !== 'delivered').length,
    new: orders.filter((o) => o.status === 'new').length,
    preparing: orders.filter((o) => o.status === 'preparing').length,
    delivered: orders.filter((o) => o.status === 'delivered').length,
  };

  const filteredOrders = orders
    .filter((order) =>
      filter === 'active' ? order.status !== 'delivered' : order.status === filter,
    )
    .sort((a, b) => {
      if (filter === 'delivered') {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

  const filterButtons: Array<{ key: OrderFilter; label: string; count: number }> = [
    { key: 'active', label: 'Aktif', count: counts.active },
    { key: 'new', label: 'Yeni', count: counts.new },
    { key: 'preparing', label: 'Hazırlanıyor', count: counts.preparing },
    { key: 'delivered', label: 'Teslim Edildi', count: counts.delivered },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--kds-canvas)]">
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--kds-border)] px-4 py-2.5">
        <div
          role="tablist"
          aria-label="Sipariş durumu filtreleri"
          className="no-scrollbar flex gap-1.5 overflow-x-auto"
        >
          {filterButtons.map((btn) => {
            const selected = filter === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setFilter(btn.key)}
                className={`min-h-[36px] shrink-0 rounded-[8px] border px-3 text-xs font-semibold tabular-nums transition-colors duration-150 ${
                  selected
                    ? 'border-[var(--kds-border-strong)] bg-[var(--kds-surface-hover)] text-[var(--kds-text)]'
                    : 'border-transparent bg-transparent text-[var(--kds-text-muted)] hover:bg-[var(--kds-surface)] hover:text-[var(--kds-text)]'
                }`}
              >
                {btn.label} ({btn.count})
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {filteredOrders.length === 0 ? (
          <div
            role="status"
            className="rounded-[8px] border border-[var(--kds-border)] bg-[var(--kds-surface-muted)] px-4 py-10 text-center text-sm font-medium text-[var(--kds-text-muted)]"
          >
            {filter === 'active'
              ? 'Bekleyen aktif sipariş yok.'
              : 'Bu filtrede sipariş yok.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filteredOrders.map((order) => {
              const canPrep = canTransitionOrderStatus(
                role,
                order.status,
                'preparing',
              );
              const canDeliver = canTransitionOrderStatus(
                role,
                order.status,
                'delivered',
              );
              const isBusy = updatingOrderId === order.id;
              const isHighlighted = highlightedTableId === order.tableId;
              const elapsedMin = getElapsedMinutes(order.createdAt, nowMs);

              const cardStyle =
                order.status === 'new'
                  ? {
                      border: 'border-[var(--kds-new-border)]',
                      header:
                        'border-[var(--kds-new-border)]/70 bg-[var(--kds-new-bg)]',
                      statusText: 'text-[var(--kds-new-text)]',
                      opacity: '',
                    }
                  : order.status === 'preparing'
                    ? {
                        border: 'border-[var(--kds-amber-border)]',
                        header:
                          'border-[var(--kds-amber-border)]/70 bg-[var(--kds-amber-bg)]',
                        statusText: 'text-[var(--kds-amber-text)]',
                        opacity: '',
                      }
                    : {
                        border: 'border-[var(--kds-border)]',
                        header:
                          'border-[var(--kds-border)] bg-[var(--kds-surface-muted)]',
                        statusText: 'text-[var(--kds-live-text)]',
                        opacity: 'opacity-75',
                      };

              const timerColor =
                order.status === 'delivered'
                  ? 'text-[var(--kds-text-muted)]'
                  : elapsedMin >= 20
                    ? 'text-[var(--kds-new-text)]'
                    : elapsedMin >= 10
                      ? 'text-[var(--kds-amber-text)]'
                      : 'text-[var(--kds-text)]';

              return (
                <article
                  key={order.id}
                  className={`flex flex-col overflow-hidden rounded-[10px] border bg-[var(--kds-surface)] ${cardStyle.border} ${cardStyle.opacity} ${
                    isHighlighted ? 'ring-1 ring-[var(--kds-focus)]' : ''
                  }`}
                >
                  <div
                    className={`flex items-start justify-between gap-3 border-b px-3.5 py-2.5 ${cardStyle.header}`}
                  >
                    <div className="min-w-0">
                      <h3 className="truncate text-xl font-bold leading-tight tracking-[-0.01em] text-[var(--kds-text)]">
                        {order.tableName}
                      </h3>
                      <span
                        className={`mt-0.5 inline-block text-[11px] font-semibold uppercase tracking-[0.05em] ${cardStyle.statusText}`}
                      >
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <div className={`text-sm font-bold leading-tight ${timerColor}`}>
                        {formatElapsedAgoTR(order.createdAt, nowMs)}
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-[var(--kds-text-muted)]">
                        {formatTimeTR(order.createdAt)}
                      </div>
                    </div>
                  </div>

                  <div className="px-3.5 py-3">
                    <ul className="divide-y divide-[var(--kds-border)]/70">
                      {order.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-baseline justify-between gap-2 py-1.5 first:pt-0 last:pb-0"
                        >
                          <div className="flex min-w-0 items-baseline gap-2.5">
                            <span className="shrink-0 text-base font-bold tabular-nums text-[var(--kds-text)]">
                              {item.quantity}×
                            </span>
                            <span className="text-[15px] font-medium leading-snug text-[var(--kds-text)]">
                              {item.name}
                            </span>
                          </div>
                          <span className="shrink-0 text-xs font-medium tabular-nums text-[var(--kds-text-muted)]">
                            {formatKurus(item.unitPriceKurus * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.note ? (
                      <div className="mt-3 rounded-[8px] border border-[var(--kds-amber-border)] bg-[var(--kds-amber-bg)] px-3 py-2 text-[13px] font-semibold leading-snug text-[var(--kds-amber-text)]">
                        Not: {order.note}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[var(--kds-border)] bg-[var(--kds-surface-muted)] px-3.5 py-2.5">
                    <span className="text-sm font-bold tabular-nums text-[var(--kds-text-muted)]">
                      {formatKurus(order.totalKurus)}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {canPrep ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onUpdateStatus(order.id, 'preparing')}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] bg-[var(--kds-action-prep)] px-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[var(--kds-action-prep-hover)] disabled:opacity-50"
                        >
                          <ChefHat className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{isBusy ? 'Güncelleniyor...' : 'Hazırlanıyor'}</span>
                        </button>
                      ) : null}

                      {canDeliver ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onUpdateStatus(order.id, 'delivered')}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] bg-[var(--kds-action-deliver)] px-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[var(--kds-action-deliver-hover)] disabled:opacity-50"
                        >
                          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{isBusy ? 'Güncelleniyor...' : 'Teslim Edildi'}</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
