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
          <p className="py-6 text-center text-sm text-[var(--color-coastal-slate)]">
            Sepetinizde henüz ürün yok.
          </p>
        ) : (
          <>
            <ul className="max-h-[36vh] divide-y divide-[var(--color-sandstone-border)] overflow-y-auto pr-1">
              {entries.map(({ item, quantity }) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-[var(--color-maritime-ink)]">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--color-coastal-slate)] tabular-nums">
                      {formatKurus(item.priceKurus)} × {quantity} ={' '}
                      <strong className="font-bold text-[var(--color-maritime-ink)]">
                        {formatKurus(item.priceKurus * quantity)}
                      </strong>
                    </p>
                  </div>

                  <div className="inline-flex shrink-0 items-center gap-1 rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)] p-1">
                    <button
                      type="button"
                      onClick={() => onDecrement(item.id)}
                      aria-label={`${item.name} azalt`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] text-[var(--color-maritime-ink)] transition-colors hover:bg-[var(--color-stone-linen)] active:scale-[0.96]"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-[24px] text-center text-sm font-bold text-[var(--color-maritime-ink)] tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onIncrement(item.id)}
                      aria-label={`${item.name} artır`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] bg-[var(--color-aegean-deep)] text-[var(--color-limewash-white)] transition-colors hover:bg-[var(--color-aegean-abyss)] active:scale-[0.96]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="order-note"
                  className="text-sm font-semibold text-[var(--color-maritime-ink)]"
                >
                  Sipariş Notu{' '}
                  <span className="text-xs font-medium text-[var(--color-coastal-slate)]">
                    (İsteğe bağlı)
                  </span>
                </label>
                <span className="text-xs font-medium text-[var(--color-coastal-slate)] tabular-nums">
                  {note.length}/300
                </span>
              </div>
              <textarea
                id="order-note"
                rows={3}
                maxLength={300}
                placeholder="Örn: Limonata az buzlu olsun, yemekler birlikte gelsin"
                value={note}
                onChange={(e) => onNoteChange(e.target.value)}
                className="mt-2 min-h-[84px] w-full resize-none rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)] px-3.5 py-3 text-[16px] leading-relaxed text-[var(--color-maritime-ink)] transition-colors placeholder:text-[var(--color-coastal-slate)]/80 focus:border-[var(--color-aegean-deep)] focus:bg-[var(--color-limewash-white)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-aegean-deep)]/25 sm:text-sm"
              />
            </div>

            <div className="flex items-center justify-between rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)] px-4 py-3">
              <span className="text-sm font-semibold text-[var(--color-coastal-slate)]">
                Bu Sipariş Toplamı
              </span>
              <span className="text-xl font-bold text-[var(--color-maritime-ink)] tabular-nums">
                {formatKurus(totalKurus)}
              </span>
            </div>

            {errorMessage ? (
              <p
                role="alert"
                className="rounded-[12px] border border-[var(--color-terracotta-border)] bg-[var(--color-terracotta-blush)] px-3.5 py-2.5 text-sm font-medium text-[var(--color-terracotta-ink)]"
              >
                {errorMessage}
              </p>
            ) : null}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClear}
                disabled={submitting}
                aria-label="Sepeti temizle"
                className="inline-flex min-h-[52px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] px-3.5 text-sm font-semibold text-[var(--color-coastal-slate)] transition-[background-color,color,transform] duration-150 hover:bg-[var(--color-sunlit-sand)] hover:text-[var(--color-maritime-ink)] active:scale-[0.99] disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Temizle</span>
              </button>
              <button
                type="button"
                onClick={onSubmit}
                disabled={submitting || entries.length === 0}
                className="min-h-[52px] flex-1 rounded-[12px] bg-[var(--color-cesme-terracotta)] px-4 text-[15px] font-bold text-[var(--color-limewash-white)] transition-[background-color,transform] duration-150 hover:bg-[var(--color-terracotta-baked)] active:scale-[0.99] disabled:opacity-60"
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
