import {
  Coffee,
  Fish,
  Minus,
  Plus,
  Sparkles,
  Utensils,
  UtensilsCrossed,
  Wine,
} from 'lucide-react';
import { useMemo } from 'react';
import {
  formatKurus,
  type MenuCategoryDto,
  type MenuItemDto,
} from '@ayayogi/shared';
import {
  getMenuItemMedia,
  SIGNATURE_PRIORITY_IDS,
  type MenuItemBadge,
} from '../config/menuMedia';

interface MenuSectionProps {
  categories: MenuCategoryDto[];
  selectedCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
  cart: Record<string, number>;
  onIncrement: (itemId: string) => void;
  onDecrement: (itemId: string) => void;
}

const CATEGORY_ICONS: Record<string, typeof Wine> = {
  'cat-drinks': Wine,
  'cat-snacks': Utensils,
  'cat-mains': Fish,
  'cat-desserts': Coffee,
};

function InlineBadgeTag({ badge }: { badge: MenuItemBadge }) {
  return (
    <span
      className={`shrink-0 text-[12px] font-semibold leading-none ${
        badge === 'İmza'
          ? 'text-[var(--color-cesme-terracotta)]'
          : 'text-[var(--color-aegean-deep)]'
      }`}
    >
      {badge}
    </span>
  );
}

export function MenuSection({
  categories,
  selectedCategoryId,
  onSelectCategory,
  cart,
  onIncrement,
  onDecrement,
}: MenuSectionProps) {
  const signatureItems = useMemo(() => {
    const allItems = categories.flatMap((cat) => cat.items);
    const byId = new Map<string, MenuItemDto>(
      allItems.map((item) => [item.id, item]),
    );
    const picked: MenuItemDto[] = [];
    const seen = new Set<string>();

    for (const id of SIGNATURE_PRIORITY_IDS) {
      const candidate = byId.get(id);
      if (candidate && candidate.isAvailable && !seen.has(candidate.id)) {
        picked.push(candidate);
        seen.add(candidate.id);
      }
      if (picked.length === 3) {
        return picked;
      }
    }

    for (const item of allItems) {
      if (item.isAvailable && !seen.has(item.id)) {
        picked.push(item);
        seen.add(item.id);
      }
      if (picked.length === 3) {
        return picked;
      }
    }

    for (const item of allItems) {
      if (!seen.has(item.id)) {
        picked.push(item);
        seen.add(item.id);
      }
      if (picked.length === 3) {
        break;
      }
    }

    return picked;
  }, [categories]);

  const visibleCategories = useMemo(
    () =>
      (selectedCategoryId === 'all'
        ? categories
        : categories.filter((c) => c.id === selectedCategoryId)
      ).map((cat) => ({
        ...cat,
        // Akıllı sıralama: mevcut ürünler üstte, "Tükendi" ürünleri en altta
        items: [...cat.items].sort(
          (a, b) =>
            Number(b.isAvailable) - Number(a.isAvailable) ||
            a.sortOrder - b.sortOrder,
        ),
      })),
    [categories, selectedCategoryId],
  );

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Menü kategorileri"
        className="no-scrollbar sticky top-0 z-20 -mx-5 flex gap-2 overflow-x-auto border-b border-[var(--color-sandstone-border)]/80 bg-[var(--color-sunlit-sand)]/95 px-5 py-2.5 backdrop-blur-sm"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategoryId === 'all'}
          onClick={() => onSelectCategory('all')}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors duration-150 ${
            selectedCategoryId === 'all'
              ? 'border-[var(--color-aegean-deep)] bg-[var(--color-aegean-deep)] text-[var(--color-limewash-white)]'
              : 'border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] text-[var(--color-maritime-ink)] hover:bg-[var(--color-stone-linen)]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Tümü</span>
        </button>

        {categories.map((cat) => {
          const selected = selectedCategoryId === cat.id;
          const CatIcon = CATEGORY_ICONS[cat.id] ?? UtensilsCrossed;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onSelectCategory(cat.id)}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors duration-150 ${
                selected
                  ? 'border-[var(--color-aegean-deep)] bg-[var(--color-aegean-deep)] text-[var(--color-limewash-white)]'
                  : 'border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] text-[var(--color-maritime-ink)] hover:bg-[var(--color-stone-linen)]'
              }`}
            >
              <CatIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>

      {selectedCategoryId === 'all' && signatureItems.length > 0 ? (
        <section aria-label="AyaYogi İmzaları" className="space-y-3">
          <h2 className="font-display text-[21px] font-semibold leading-tight tracking-[-0.015em] text-[var(--color-maritime-ink)]">
            AyaYogi İmzaları
          </h2>

          <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2">
            {signatureItems.map((item) => {
              const media = getMenuItemMedia(item);
              const qty = cart[item.id] ?? 0;
              const badge = media.badge ?? 'İmza';

              return (
                <article
                  key={item.id}
                  className="group w-[210px] shrink-0 snap-start overflow-hidden rounded-[16px] border border-[var(--color-sandstone-border)] bg-[var(--color-limewash-white)] shadow-[0_8px_20px_-12px_rgba(22,36,43,0.18)] transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div className="relative h-[132px] w-full overflow-hidden bg-[var(--color-stone-linen)]">
                    <img
                      src={media.image}
                      alt={item.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0c1d24]/30 via-transparent to-transparent"
                    />
                    <div className="absolute top-2.5 left-2.5">
                      <span className="inline-flex items-center rounded-full bg-[#16242b]/80 px-2.5 py-0.5 text-[12px] font-semibold text-[#f7f3eb] backdrop-blur-sm">
                        {badge}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5">
                    <h3 className="font-display text-[16px] font-semibold leading-snug text-[var(--color-maritime-ink)]">
                      {item.name}
                    </h3>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-[16px] font-bold text-[var(--color-aegean-deep)] tabular-nums">
                        {formatKurus(item.priceKurus)}
                      </span>

                      <button
                        type="button"
                        disabled={!item.isAvailable}
                        onClick={() => onIncrement(item.id)}
                        aria-label={`${item.name} hızlı ekle`}
                        className="inline-flex h-9 min-w-[36px] items-center justify-center gap-1 rounded-full bg-[var(--color-aegean-deep)] px-2.5 text-[13px] font-bold text-white transition-[background-color,transform] duration-150 hover:bg-[var(--color-aegean-abyss)] active:scale-[0.94] disabled:opacity-45"
                      >
                        {qty > 0 ? (
                          <span className="tabular-nums">{qty}</span>
                        ) : null}
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {visibleCategories.map((category) => (
        <section key={category.id} className="space-y-3">
          <div className="flex items-baseline justify-between gap-2 pt-1">
            <h2 className="font-display text-[20px] font-semibold leading-snug tracking-[-0.015em] text-[var(--color-maritime-ink)]">
              {category.name}
            </h2>
            <span className="text-[13px] font-medium text-[var(--color-coastal-slate)] tabular-nums">
              {category.items.length} çeşit
            </span>
          </div>

          <div className="space-y-3">
            {category.items.map((item) => {
              const qty = cart[item.id] ?? 0;
              const media = getMenuItemMedia(item);

              if (!item.isAvailable) {
                return (
                  <article
                    key={item.id}
                    className="flex items-center gap-3 rounded-[16px] border border-dashed border-[var(--color-sandstone-border)] bg-[var(--color-stone-linen)]/45 p-2.5"
                  >
                    <div className="h-[56px] w-[56px] shrink-0 overflow-hidden rounded-[10px] bg-[var(--color-stone-linen)]">
                      <img
                        src={media.image}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover grayscale-[65%] opacity-70"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-[14px] font-semibold text-[#4f5d64]">
                        {item.name}
                      </h3>
                      <p className="mt-0.5 text-[13px] font-medium text-[#5c6b72] line-through tabular-nums">
                        {formatKurus(item.priceKurus)}
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full border border-[var(--color-warm-clay-border)] bg-[var(--color-warm-clay-bg)] px-2.5 py-1 text-[13px] font-semibold text-[var(--color-warm-clay-fg)]">
                      Tükendi
                    </span>
                  </article>
                );
              }

              return (
                <article
                  key={item.id}
                  className={`group flex items-stretch gap-3 rounded-[16px] border p-3 transition-[border-color,box-shadow] duration-150 ${
                    qty > 0
                      ? 'border-[var(--color-aegean-deep)]/85 bg-[var(--color-limewash-white)] shadow-[0_10px_22px_-12px_rgba(14,90,107,0.28)]'
                      : 'border-[var(--color-sandstone-border)]/90 bg-[var(--color-limewash-white)] shadow-[0_6px_16px_-12px_rgba(22,36,43,0.14)]'
                  }`}
                >
                  <div className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[12px] bg-[var(--color-stone-linen)]">
                    <img
                      src={media.image}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-[15px] font-bold leading-snug text-[var(--color-maritime-ink)]">
                          {item.name}
                        </h3>
                        {media.badge ? (
                          <InlineBadgeTag badge={media.badge} />
                        ) : null}
                      </div>

                      {item.description ? (
                        <p className="mt-1 line-clamp-2 text-[13px] leading-[1.45] text-[var(--color-coastal-slate)]">
                          {item.description}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span
                        className={`text-[15px] font-bold leading-none tabular-nums ${
                          qty > 0
                            ? 'text-[var(--color-aegean-deep)]'
                            : 'text-[var(--color-maritime-ink)]'
                        }`}
                      >
                        {formatKurus(item.priceKurus)}
                      </span>

                      <div
                        className={`inline-flex items-center gap-1 rounded-full border p-0.5 transition-colors ${
                          qty > 0
                            ? 'border-[var(--color-aegean-border)] bg-[var(--color-aegean-mist)]'
                            : 'border-[var(--color-sandstone-border)] bg-[var(--color-sunlit-sand)]'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={qty === 0}
                          onClick={() => onDecrement(item.id)}
                          aria-label={`${item.name} azalt`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-limewash-white)] text-[var(--color-maritime-ink)] transition-colors hover:bg-[var(--color-stone-linen)] active:scale-[0.94] disabled:cursor-default disabled:opacity-35"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span
                          aria-label={`${item.name} adedi`}
                          className="min-w-[22px] text-center text-[13px] font-bold text-[var(--color-maritime-ink)] tabular-nums"
                        >
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrement(item.id)}
                          aria-label={`${item.name} artır`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-aegean-deep)] text-[var(--color-limewash-white)] transition-colors hover:bg-[var(--color-aegean-abyss)] active:scale-[0.94]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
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
