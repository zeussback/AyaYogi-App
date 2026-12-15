import { Minus, Plus, Trash2 } from 'lucide-react';
import { formatKurus, type MenuItemDto } from '@ayayogi/shared';
import { Modal } from './Modal';

export interface CartEntry {
  item: MenuItemDto;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  entries: CartEntry[];
  note: string;
  onNoteChange: (note: string) => void;
  onIncrement: (itemId: string) => void;
  onDecrement: (itemId: string) => void;
  onClear: () => void;
  onClose: () => void;
  onSubmit: () => void;
  submitting: boolean;
  errorMessage: string | null;
}

export function CartDrawer({
  open,
  entries,
  note,
  onNoteChange,
  onIncrement,
  onDecrement,
  onClear,
  onClose,
  onSubmit,
  submitting,
  errorMessage,
}: CartDrawerProps) {
  const totalKurus = entries.reduce(
    (sum, entry) => sum + entry.item.priceKurus * entry.quantity,
    0,
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Sipariş Özeti"
      description="Siparişiniz doğrudan mutfak ve servise iletilecektir."
    >
      <div className="space-y-4">
        {entries.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--text-muted)]">
            Sepetinizde henüz ürün yok.
          </p>
        ) : (
          <>
            <ul className="max-h-64 divide-y divide-[var(--border-subtle)] overflow-y-auto pr-1">
              {entries.map(({ item, quantity }) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[var(--text-ink)]">
                      {item.name}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums">
                      {formatKurus(item.priceKurus)} × {quantity} ={' '}
                      <strong className="text-[var(--text-ink)]">
                        {formatKurus(item.priceKurus * quantity)}
                      </strong>
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] p-0.5">
                    <button
                      type="button"
                      onClick={() => onDecrement(item.id)}
                      aria-label={`${item.name} azalt`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-[var(--bg-sand)]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-5 text-center text-xs font-bold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onIncrement(item.id)}
                      aria-label={`${item.name} artır`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-[var(--bg-sand)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div>
              <label
                htmlFor="order-note"
                className="block text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]"
              >
                Sipariş Notu (İsteğe Bağlı)
              </label>
              <textarea
                id="order-note"
                rows={2}
                maxLength={300}
                placeholder="Örn: Limonata az buzlu olsun, yemekler birlikte gelsin"
                value={note}
                onChange={(e) => onNoteChange(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sand)] px-3 py-2 text-sm text-[var(--text-ink)] focus:border-[var(--accent-aegean)] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sand)] px-3.5 py-2.5">
              <span className="text-sm font-semibold text-[var(--text-muted)]">
                Bu Sipariş Toplamı
              </span>
              <span className="text-lg font-bold text-[var(--text-ink)] tabular-nums">
                {formatKurus(totalKurus)}
              </span>
            </div>

            {errorMessage ? (
              <p
                role="alert"
                className="rounded-lg border border-[#ebc5ba] bg-[#fdf1ed] px-3 py-2 text-sm font-medium text-[#8c2f16]"
              >
                {errorMessage}
              </p>
            ) : null}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClear}
                disabled={submitting}
                aria-label="Sepeti temizle"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-3 text-sm font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-sand)] disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                Temizle
              </button>
              <button
                type="button"
                onClick={onSubmit}
                disabled={submitting || entries.length === 0}
                className="flex-1 rounded-xl bg-[var(--accent-terracotta)] px-4 py-3 text-sm font-bold text-white hover:bg-[#ad4c2d] disabled:opacity-60"
              >
                {submitting ? 'Gönderiliyor...' : 'Siparişi Onayla ve Gönder'}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
