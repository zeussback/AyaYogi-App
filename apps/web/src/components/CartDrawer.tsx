import gsap from 'gsap';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatKurus, type MenuItemDto } from '@ayayogi/shared';
import emptyPlateAnimation from '../animations/emptyPlate.lottie';
import { LottieIcon } from './LottieIcon';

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
  const [mounted, setMounted] = useState(open);
  const scrimRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (open) {
      setMounted(true);
    }
  }, [open]);

  useEffect(() => {
    if (!mounted) {
      return;
    }

    const scrimEl = scrimRef.current;
    const panelEl = panelRef.current;
    if (!scrimEl || !panelEl) {
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.killTweensOf([scrimEl, panelEl]);

    if (open) {
      gsap.fromTo(
        scrimEl,
        { opacity: 0 },
        { opacity: 1, duration: reduced ? 0 : 0.25, ease: 'power2.out' },
      );
      gsap.fromTo(
        panelEl,
        { y: reduced ? 0 : '100%', opacity: reduced ? 1 : 0.92 },
        { y: '0%', opacity: 1, duration: reduced ? 0 : 0.25, ease: 'power2.out' },
      );
    } else {
      gsap.to(scrimEl, {
        opacity: 0,
        duration: reduced ? 0 : 0.25,
        ease: 'power2.out',
      });
      gsap.to(panelEl, {
        y: reduced ? 0 : '100%',
        opacity: reduced ? 1 : 0.92,
        duration: reduced ? 0 : 0.25,
        ease: 'power2.out',
        onComplete: () => {
          setMounted(false);
        },
      });
    }

    return () => {
      gsap.killTweensOf([scrimEl, panelEl]);
    };
  }, [open, mounted]);

  useEffect(() => {
    if (!open || !mounted) {
      return;
    }

    const previousFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocused?.focus?.();
    };
  }, [open, mounted]);

  if (!mounted) {
    return null;
  }

  const totalKurus = entries.reduce(
    (sum, entry) => sum + entry.item.priceKurus * entry.quantity,
    0,
  );

  return (
    <div
      ref={scrimRef}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim-modal)] p-0"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        aria-describedby="cart-drawer-desc"
        className="w-full max-w-md rounded-t-[24px] border-x border-t border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-sheet)]"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--color-sandstone-border)]"
        />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="cart-drawer-title"
              className="font-display text-[20px] font-semibold leading-snug text-[var(--color-maritime-ink)]"
            >
              Sipariş Özeti
            </h2>
            <p
              id="cart-drawer-desc"
              className="mt-0.5 text-xs text-[var(--color-coastal-slate)]"
            >
              Siparişiniz doğrudan mutfak ve servise iletilecektir.
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)] text-[var(--color-maritime-ink)] transition-colors hover:bg-[var(--color-stone-linen)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {entries.length === 0 ? (
            <div className="flex flex-col items-center py-6 text-center">
              <div className="flex h-[108px] w-[108px] items-center justify-center rounded-full border border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)]">
                <LottieIcon src={emptyPlateAnimation} size={100} loop speed={0.9} />
              </div>
              <p className="mt-3 text-sm font-medium text-[var(--color-coastal-slate)]">
                Sepetinizde henüz ürün yok.
              </p>
            </div>
          ) : (
            <>
              <ul className="max-h-[34vh] divide-y divide-[var(--color-sandstone-border)] overflow-y-auto pr-1">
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

                    <div className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)] p-1">
                      <button
                        type="button"
                        onClick={() => onDecrement(item.id)}
                        aria-label={`${item.name} azalt`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] text-[var(--color-maritime-ink)] transition-colors hover:bg-[var(--color-stone-linen)] active:scale-[0.96]"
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
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-aegean-deep)] text-[var(--color-limewash-white)] transition-colors hover:bg-[var(--color-aegean-abyss)] active:scale-[0.96]"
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
                  rows={2}
                  maxLength={300}
                  placeholder="Örn: Limonata az buzlu olsun, yemekler birlikte gelsin"
                  value={note}
                  onChange={(e) => onNoteChange(e.target.value)}
                  className="mt-2 min-h-[76px] w-full resize-none rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)] px-3.5 py-2.5 text-[16px] leading-relaxed text-[var(--color-maritime-ink)] transition-colors placeholder:text-[var(--color-coastal-slate)]/80 focus:border-[var(--color-aegean-deep)] focus:bg-[var(--color-limewash-white)] focus:outline-none sm:text-sm"
                />
              </div>

              <div className="flex items-center justify-between rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)] px-4 py-3">
                <span className="text-sm font-semibold text-[var(--color-coastal-slate)]">
                  Toplam Tutar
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
                  className="inline-flex min-h-[52px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] px-3.5 text-sm font-semibold text-[var(--color-coastal-slate)] transition-colors hover:bg-[var(--color-sunlit-sand)] hover:text-[var(--color-maritime-ink)] active:scale-[0.99] disabled:opacity-50"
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
                  {submitting ? 'Gönderiliyor...' : 'Siparişi Gönder'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
