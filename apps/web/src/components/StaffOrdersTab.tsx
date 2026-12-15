import { Check, ChefHat, ClipboardList } from 'lucide-react';
import { useState } from 'react';
import {
  canTransitionOrderStatus,
  formatKurus,
  type OrderDto,
  type OrderStatus,
  type StaffRole,
} from '@ayayogi/shared';
import { formatElapsedTR, formatTimeTR } from '../utils/time';
import { OrderStatusBadge } from './StatusBadge';

type OrderFilter = 'active' | OrderStatus;

interface StaffOrdersTabProps {
  orders: OrderDto[];
  role: StaffRole;
  updatingOrderId: string | null;
  onUpdateStatus: (orderId: string, nextStatus: 'preparing' | 'delivered') => void;
}

export function StaffOrdersTab({
  orders,
  role,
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

  const filteredOrders = orders.filter((order) =>
    filter === 'active' ? order.status !== 'delivered' : order.status === filter,
  );

  const filterButtons: Array<{ key: OrderFilter; label: string; count: number }> = [
    { key: 'active', label: 'Aktif', count: counts.active },
    { key: 'new', label: 'Yeni', count: counts.new },
    { key: 'preparing', label: 'Hazırlanıyor', count: counts.preparing },
    { key: 'delivered', label: 'Teslim Edildi', count: counts.delivered },
  ];

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Sipariş durumu filtreleri"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {filterButtons.map((btn) => (
          <button
            key={btn.key}
            type="button"
            role="tab"
            aria-selected={filter === btn.key}
            onClick={() => setFilter(btn.key)}
            className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
              filter === btn.key
                ? 'border-[var(--accent-aegean)] bg-[var(--accent-aegean)] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]'
            }`}
          >
            {btn.label}{' '}
            <span className="ml-1 opacity-80 tabular-nums">({btn.count})</span>
          </button>
        ))}
      </div>

      {filteredOrders.length === 0 ? (
        <div
          role="status"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-10 text-center"
        >
          <ClipboardList className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
          <h3 className="mt-3 text-base font-semibold text-[var(--text-ink)]">
            Bu filtrede sipariş yok
          </h3>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Müşterilerden yeni sipariş geldiğinde burada otomatik olarak belirecektir.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredOrders.map((order) => {
            const canPrep = canTransitionOrderStatus(role, order.status, 'preparing');
            const canDeliver = canTransitionOrderStatus(role, order.status, 'delivered');
            const isBusy = updatingOrderId === order.id;

            return (
              <article
                key={order.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[var(--text-ink)]">
                        {order.tableName}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] tabular-nums">
                        {formatTimeTR(order.createdAt)} · {formatElapsedTR(order.createdAt)}
                      </p>
                    </div>
                    <OrderStatusBadge status={order.status} />
                  </div>

                  <ul className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                    {order.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="font-medium text-[var(--text-ink)]">
                          <strong className="tabular-nums">{item.quantity}×</strong>{' '}
                          {item.name}
                        </span>
                        <span className="text-xs text-[var(--text-muted)] tabular-nums">
                          {formatKurus(item.unitPriceKurus * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {order.note ? (
                    <p className="mt-2.5 rounded-lg border border-[#ecd7a4] bg-[#fcf6e5] px-3 py-1.5 text-xs font-medium text-[#7a5409]">
                      Müşteri Notu: {order.note}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
                  <span className="text-sm font-bold text-[var(--text-ink)] tabular-nums">
                    {formatKurus(order.totalKurus)}
                  </span>

                  <div className="flex gap-2">
                    {canPrep ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onUpdateStatus(order.id, 'preparing')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-aegean)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-aegean-dark)] disabled:opacity-60"
                      >
                        <ChefHat className="h-3.5 w-3.5" />
                        {isBusy ? 'Güncelleniyor...' : 'Hazırlanıyor'}
                      </button>
                    ) : null}

                    {canDeliver ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onUpdateStatus(order.id, 'delivered')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#12613a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0d4a2c] disabled:opacity-60"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {isBusy ? 'Güncelleniyor...' : 'Teslim Edildi'}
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
  );
}
