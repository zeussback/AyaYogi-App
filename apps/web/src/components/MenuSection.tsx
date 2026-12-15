import { Minus, Plus } from 'lucide-react';
import { formatKurus, type MenuCategoryDto } from '@ayayogi/shared';

interface MenuSectionProps {
  categories: MenuCategoryDto[];
  selectedCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
  cart: Record<string, number>;
  onIncrement: (itemId: string) => void;
  onDecrement: (itemId: string) => void;
}

export function MenuSection({
  categories,
  selectedCategoryId,
  onSelectCategory,
  cart,
  onIncrement,
  onDecrement,
}: MenuSectionProps) {
  const visibleCategories =
    selectedCategoryId === 'all'
      ? categories
      : categories.filter((c) => c.id === selectedCategoryId);

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Menü kategorileri"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategoryId === 'all'}
          onClick={() => onSelectCategory('all')}
          className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
            selectedCategoryId === 'all'
              ? 'border-[var(--accent-aegean)] bg-[var(--accent-aegean)] text-white'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]'
          }`}
        >
          Tümü
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={selectedCategoryId === cat.id}
            onClick={() => onSelectCategory(cat.id)}
            className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
              selectedCategoryId === cat.id
                ? 'border-[var(--accent-aegean)] bg-[var(--accent-aegean)] text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {visibleCategories.map((category) => (
        <section key={category.id} className="space-y-2.5">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--text-muted)]">
            {category.name}
          </h2>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {category.items.map((item) => {
              const qty = cart[item.id] ?? 0;
              return (
                <article
                  key={item.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                    item.isAvailable
                      ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/70 opacity-75'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--text-ink)]">
                        {item.name}
                      </h3>
                      {!item.isAvailable ? (
                        <span className="shrink-0 rounded-full bg-[var(--status-occupied-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-occupied-fg)]">
                          Tükendi
                        </span>
                      ) : null}
                    </div>
                    {item.description ? (
                      <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
                        {item.description}
                      </p>
                    ) : null}
                    <p className="mt-2 text-sm font-bold text-[var(--accent-aegean)] tabular-nums">
                      {formatKurus(item.priceKurus)}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {!item.isAvailable ? (
                      <span className="inline-block rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)]">
                        Yok
                      </span>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onIncrement(item.id)}
                        aria-label={`${item.name} sepete ekle`}
                        className="inline-flex h-10 items-center gap-1 rounded-xl border border-[var(--accent-aegean)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--accent-aegean)] hover:bg-[var(--accent-aegean)] hover:text-white"
                      >
                        <Plus className="h-4 w-4" />
                        Ekle
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--accent-aegean)] bg-[#edf6f8] p-1">
                        <button
                          type="button"
                          onClick={() => onDecrement(item.id)}
                          aria-label={`${item.name} azalt`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[var(--text-ink)] hover:bg-[var(--bg-surface-muted)]"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="min-w-6 text-center text-sm font-bold text-[var(--text-ink)] tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrement(item.id)}
                          aria-label={`${item.name} artır`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-aegean)] text-white hover:bg-[var(--accent-aegean-dark)]"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
