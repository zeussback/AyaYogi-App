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
    <div className="space-y-5">
      {categories.map((category) => (
        <section key={category.id} className="space-y-2.5">
          <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--text-muted)]">
            {category.name}
          </h3>
          <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {category.items.map((item) => {
              const busy = updatingItemId === item.id;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[var(--text-ink)]">
                      {item.name}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums">
                      {formatKurus(item.priceKurus)}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.isAvailable}
                    disabled={busy}
                    onClick={() => onToggleAvailability(item.id, !item.isAvailable)}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                      item.isAvailable
                        ? 'border-[#b9dfc9] bg-[#e7f6ee] text-[#12613a] hover:bg-[#d7efe1]'
                        : 'border-[#ebc5ba] bg-[#fdf1ed] text-[#8c2f16] hover:bg-[#fae2db]'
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
