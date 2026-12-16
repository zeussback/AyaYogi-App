import { formatKurus, type MenuCategoryDto } from '@ayayogi/shared';

interface StaffMenuTabProps {
  categories: MenuCategoryDto[];
  updatingItemId: string | null;
  onToggleAvailability: (itemId: string, nextAvailable: boolean) => void;
}

export function StaffMenuTab({
  categories,
  updatingItemId,
  onToggleAvailability,
}: StaffMenuTabProps) {
  return (
    <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
      {categories.map((category) => (
        <section
          key={category.id}
          className="overflow-hidden rounded-[10px] border border-[var(--kds-border)] bg-[var(--kds-surface)]"
        >
          <div className="flex items-baseline justify-between gap-2 border-b border-[var(--kds-border)] bg-[var(--kds-surface-muted)] px-3.5 py-2.5">
            <h2 className="text-xs font-bold uppercase tracking-[0.05em] text-[var(--kds-text)]">
              {category.name}
            </h2>
            <span className="text-xs font-medium text-[var(--kds-text-muted)] tabular-nums">
              {category.items.length} ürün
            </span>
          </div>

          <div className="divide-y divide-[var(--kds-border)]">
            {category.items.map((item) => {
              const busy = updatingItemId === item.id;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[var(--kds-text)]">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[var(--kds-text-muted)] tabular-nums">
                      {formatKurus(item.priceKurus)}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.isAvailable}
                    disabled={busy}
                    onClick={() =>
                      onToggleAvailability(item.id, !item.isAvailable)
                    }
                    className={`min-h-[44px] min-w-[96px] shrink-0 rounded-[8px] border px-3 text-xs font-bold transition-colors duration-150 disabled:opacity-50 ${
                      item.isAvailable
                        ? 'border-[var(--kds-live-border)] bg-[var(--kds-live-bg)] text-[var(--kds-live-text)] hover:border-[var(--kds-live-text)]'
                        : 'border-[var(--kds-new-border)] bg-[var(--kds-new-bg)] text-[var(--kds-new-text)] hover:border-[var(--kds-new-text)]'
                    }`}
                  >
                    {busy
                      ? 'Kaydediliyor...'
                      : item.isAvailable
                        ? 'Mevcut'
                        : 'Tükendi'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
