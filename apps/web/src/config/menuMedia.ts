import type { MenuItemDto } from '@ayayogi/shared';

export const HERO_COVER_IMAGE = '/images/hero-ayayogi.jpg';

export type MenuItemBadge = 'İmza' | 'Popüler';

export interface MenuItemMediaConfig {
  image: string;
  badge?: MenuItemBadge;
}

/**
 * Mekan kendi profesyonel ürün fotoğraflarını yüklediğinde
 * yalnızca bu haritadaki dosya yollarını güncellemek yeterlidir.
 */
export const MENU_ITEM_MEDIA: Record<string, MenuItemMediaConfig> = {
  'item-limonata': { image: '/images/menu/mojito.jpg' },
  'item-buzlu-latte': { image: '/images/menu/iced-coffee.jpg' },
  'item-ayayogi-spritz': { image: '/images/menu/spritz.jpg', badge: 'İmza' },
  'item-mojito': { image: '/images/menu/mojito.jpg', badge: 'Popüler' },

  'item-patates': { image: '/images/menu/truffle-fries.jpg', badge: 'Popüler' },
  'item-kalamar': { image: '/images/menu/calamari.jpg', badge: 'İmza' },
  'item-ege-tabagi': { image: '/images/menu/ege-meze.jpg', badge: 'İmza' },
  'item-club-sandvic': { image: '/images/menu/smash-burger.jpg' },

  'item-levrek': { image: '/images/menu/levrek.jpg', badge: 'İmza' },
  'item-burger': { image: '/images/menu/smash-burger.jpg', badge: 'Popüler' },
  'item-karides-linguine': { image: '/images/menu/linguine.jpg', badge: 'Popüler' },
  'item-burrata-salata': { image: '/images/menu/ege-meze.jpg' },

  'item-san-sebastian': { image: '/images/menu/turkish-coffee.jpg', badge: 'Popüler' },
  'item-dondurma': { image: '/images/menu/turkish-coffee.jpg', badge: 'İmza' },
  'item-turk-kahvesi': { image: '/images/menu/turkish-coffee.jpg' },
  'item-espresso-tonic': { image: '/images/menu/iced-coffee.jpg' },
};

export const CATEGORY_FALLBACK_MEDIA: Record<string, string> = {
  'cat-drinks': '/images/menu/spritz.jpg',
  'cat-snacks': '/images/menu/truffle-fries.jpg',
  'cat-mains': '/images/menu/levrek.jpg',
  'cat-desserts': '/images/menu/turkish-coffee.jpg',
};

export const DEFAULT_MENU_IMAGE = '/images/menu/ege-meze.jpg';

export const SIGNATURE_PRIORITY_IDS = [
  'item-ayayogi-spritz',
  'item-levrek',
  'item-burger',
  'item-mojito',
  'item-kalamar',
  'item-ege-tabagi',
] as const;

export function getMenuItemMedia(item: MenuItemDto): MenuItemMediaConfig {
  const mapped = MENU_ITEM_MEDIA[item.id];
  if (mapped) {
    return mapped;
  }
  return {
    image: CATEGORY_FALLBACK_MEDIA[item.categoryId] ?? DEFAULT_MENU_IMAGE,
  };
}
