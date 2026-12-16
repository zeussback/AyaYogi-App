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
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Menü kategorileri"
        className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategoryId === 'all'}
          onClick={() => onSelectCategory('all')}
          className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-4 text-[13px] font-semibold transition-colors duration-150 ${
            selectedCategoryId === 'all'
              ? 'border-[var(--color-aegean-deep)] bg-[var(--color-aegean-deep)] text-[var(--color-limewash-white)]'
              : 'border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] text-[var(--color-maritime-ink)] hover:bg-[var(--color-stone-linen)]'
          }`}
        >
          Tümü
        </button>
        {categories.map((cat) => {
          const selected = selectedCategoryId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onSelectCategory(cat.id)}
              className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-4 text-[13px] font-semibold transition-colors duration-150 ${
                selected
                  ? 'border-[var(--color-aegean-deep)] bg-[var(--color-aegean-deep)] text-[var(--color-limewash-white)]'
                  : 'border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] text-[var(--color-maritime-ink)] hover:bg-[var(--color-stone-linen)]'
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {visibleCategories.map((category) => (
        <section key={category.id} className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-[20px] font-semibold leading-snug tracking-[-0.015em] text-[var(--color-maritime-ink)]">
              {category.name}
            </h2>
            <span className="text-xs font-semibold text-[var(--color-coastal-slate)] tabular-nums">
              {category.items.length} çeşit
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {category.items.map((item) => {
              const qty = cart[item.id] ?? 0;
              return (
                <article
                  key={item.id}
                  className={`flex items-center justify-between gap-3 rounded-[16px] border p-4 transition-colors duration-150 ${
                    !item.isAvailable
                      ? 'border-[var(--color-sandstone-border)] bg-[var(--color-stone-linen)]/80'
                      : qty > 0
                        ? 'border-[var(--color-aegean-deep)] bg-[var(--color-limewash-white)]'
                        : 'border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[15px] font-bold leading-snug text-[var(--color-maritime-ink)]">
                        {item.name}
                      </h3>
                      {!item.isAvailable ? (
                        <span className="shrink-0 rounded-full border border-[var(--color-warm-clay-border)] bg-[var(--color-warm-clay-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-warm-clay-fg)]">
                          Tükendi
                        </span>
                      ) : null}
                    </div>
                    {item.description ? (
                      <p className="mt-1 text-[13px] leading-relaxed text-[var(--color-coastal-slate)]">
                        {item.description}
                      </p>
                    ) : null}
                    <p className="mt-2.5 text-[15px] font-bold text-[var(--color-aegean-deep)] tabular-nums">
                      {formatKurus(item.priceKurus)}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {!item.isAvailable ? (
                      <span className="inline-flex min-h-[44px] items-center rounded-[12px] border border-[var(--color-sandstone-border)] px-3 text-xs font-semibold text-[var(--color-coastal-slate)]">
                        Yok
                      </span>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onIncrement(item.id)}
                        aria-label={`${item.name} sepete ekle`}
                        className="inline-flex min-h-[44px] min-w-[84px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--color-aegean-deep)] bg-[var(--color-limewash-white)] px-3.5 text-[13px] font-semibold text-[var(--color-aegean-deep)] transition-[background-color,color,transform] duration-150 hover:bg-[var(--color-aegean-deep)] hover:text-[var(--color-limewash-white)] active:scale-[0.97]"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Ekle</span>
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1 rounded-[14px] border border-[var(--color-aegean-border)] bg-[var(--color-aegean-mist)] p-1">
                        <button
                          type="button"
                          onClick={() => onDecrement(item.id)}
                          aria-label={`${item.name} azalt`}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-[var(--color-limewash-white)] text-[var(--color-maritime-ink)] transition-colors hover:bg-[var(--color-stone-linen)] active:scale-[0.96]"
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="min-w-[28px] text-center text-[15px] font-bold text-[var(--color-maritime-ink)] tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrement(item.id)}
                          aria-label={`${item.name} artır`}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-[var(--color-aegean-deep)] text-[var(--color-limewash-white)] transition-colors hover:bg-[var(--color-aegean-abyss)] active:scale-[0.96]"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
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
