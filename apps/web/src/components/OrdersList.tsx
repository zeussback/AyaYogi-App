import { ReceiptText } from 'lucide-react';
import { formatKurus, type OrderDto } from '@ayayogi/shared';
import { formatTimeTR } from '../utils/time';
import { OrderStatusBadge } from './StatusBadge';

interface OrdersListProps {
  orders: OrderDto[];
  totalKurus: number;
  onGoToMenu: () => void;
}

export function OrdersList({
  orders,
  totalKurus,
  onGoToMenu,
}: OrdersListProps) {
  if (orders.length === 0) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-10 text-center"
      >
        <ReceiptText className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
        <h3 className="mt-3 text-base font-semibold text-[var(--text-ink)]">
          Henüz sipariş vermediniz
        </h3>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Menüden ürün ekleyerek masanız için ilk siparişinizi verebilirsiniz.
        </p>
        <button
          type="button"
          onClick={onGoToMenu}
          className="mt-4 rounded-xl bg-[var(--accent-aegean)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-aegean-dark)]"
        >
          Menüye Dön
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Masa Toplam Adisyonu
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {orders.length} sipariş · Ödeme kasada / garson ile yapılır
          </p>
        </div>
        <p className="text-xl font-bold text-[var(--accent-aegean)] tabular-nums">
          {formatKurus(totalKurus)}
        </p>
      </div>

      <ul className="space-y-3">
        {orders.map((order, idx) => (
          <li
            key={order.id}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[var(--text-ink)]">
                  Sipariş #{orders.length - idx}
                </span>
                <span className="text-xs text-[var(--text-muted)] tabular-nums">
                  {formatTimeTR(order.createdAt)}
                </span>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>

            <ul className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="text-[var(--text-ink)]">
                    <strong className="tabular-nums">{item.quantity}×</strong>{' '}
                    {item.name}
                  </span>
                  <span className="font-medium text-[var(--text-muted)] tabular-nums">
                    {formatKurus(item.unitPriceKurus * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            {order.note ? (
              <p className="mt-2.5 rounded-lg bg-[var(--bg-sand)] px-3 py-1.5 text-xs text-[var(--text-muted)]">
                Not: <span className="text-[var(--text-ink)]">{order.note}</span>
              </p>
            ) : null}

            <div className="mt-3 flex justify-end border-t border-[var(--border-subtle)] pt-2.5 text-sm font-bold text-[var(--text-ink)] tabular-nums">
              Toplam: {formatKurus(order.totalKurus)}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
