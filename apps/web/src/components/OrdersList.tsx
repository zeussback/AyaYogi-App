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
        className="rounded-[16px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] px-6 py-10 text-center"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)]">
          <ReceiptText
            className="h-6 w-6 text-[var(--color-aegean-deep)]"
            aria-hidden="true"
          />
        </div>
        <h3 className="font-display mt-4 text-[20px] font-semibold text-[var(--color-maritime-ink)]">
          Henüz sipariş vermediniz
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-coastal-slate)]">
          Menüden ürün ekleyerek masanız için ilk siparişinizi verebilirsiniz.
        </p>
        <button
          type="button"
          onClick={onGoToMenu}
          className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-[12px] bg-[var(--color-aegean-deep)] px-5 text-sm font-semibold text-[var(--color-limewash-white)] transition-[background-color,transform] duration-150 hover:bg-[var(--color-aegean-abyss)] active:scale-[0.99]"
        >
          Menüye Dön
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--color-aegean-border)] bg-[var(--color-aegean-mist)] px-4 py-4">
        <div className="min-w-0">
          <p className="text-[15px] font-bold text-[var(--color-maritime-ink)]">
            Masa Toplam Adisyonu
          </p>
          <p className="mt-0.5 text-xs font-medium text-[var(--color-coastal-slate)]">
            {orders.length} sipariş · Ödeme kasada / garson ile yapılır
          </p>
        </div>
        <p className="shrink-0 text-[22px] font-bold text-[var(--color-aegean-deep)] tabular-nums">
          {formatKurus(totalKurus)}
        </p>
      </div>

      <ul className="space-y-3">
        {orders.map((order, idx) => (
          <li
            key={order.id}
            className="rounded-[16px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-bold text-[var(--color-maritime-ink)]">
                  Sipariş #{orders.length - idx}
                </span>
                <span className="text-xs font-medium text-[var(--color-coastal-slate)] tabular-nums">
                  {formatTimeTR(order.createdAt)}
                </span>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>

            <ul className="mt-3 space-y-2 border-t border-[var(--color-sandstone-border)] pt-3">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="text-[var(--color-maritime-ink)]">
                    <strong className="font-bold tabular-nums">
                      {item.quantity}×
                    </strong>{' '}
                    {item.name}
                  </span>
                  <span className="shrink-0 font-medium text-[var(--color-coastal-slate)] tabular-nums">
                    {formatKurus(item.unitPriceKurus * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            {order.note ? (
              <p className="mt-3 rounded-[10px] border border-[var(--color-sun-ochre-border)] bg-[var(--color-sun-ochre-bg)] px-3 py-2 text-xs font-medium text-[var(--color-sun-ochre-fg)]">
                Not: {order.note}
              </p>
            ) : null}

            <div className="mt-3 flex items-center justify-between border-t border-[var(--color-sandstone-border)] pt-3">
              <span className="text-xs font-semibold text-[var(--color-coastal-slate)]">
                Sipariş Toplamı
              </span>
              <span className="text-[15px] font-bold text-[var(--color-maritime-ink)] tabular-nums">
                {formatKurus(order.totalKurus)}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
