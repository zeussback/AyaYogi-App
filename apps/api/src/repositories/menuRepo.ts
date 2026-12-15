import type { DatabaseSync } from 'node:sqlite';
import {
  ERROR_CODES,
  type MenuCategoryDto,
  type MenuItemDto,
} from '@ayayogi/shared';
import { AppError } from '../errors.js';

interface CategoryRow {
  id: string;
  name: string;
  sort_order: number;
}

interface MenuItemRow {
  id: string;
  category_id: string;
  name: string;
  description: string;
  price_kurus: number;
  is_available: number;
  sort_order: number;
}

function mapMenuItem(row: MenuItemRow): MenuItemDto {
  return {
    id: row.id,
    categoryId: row.category_id,
    name: row.name,
    description: row.description,
    priceKurus: Number(row.price_kurus),
    isAvailable: row.is_available === 1,
    sortOrder: Number(row.sort_order),
  };
}

export class MenuRepository {
  constructor(private readonly db: DatabaseSync) {}

  listCategoriesWithItems(): MenuCategoryDto[] {
    const categories = this.db
      .prepare('SELECT id, name, sort_order FROM menu_categories ORDER BY sort_order ASC')
      .all() as unknown as CategoryRow[];

    const items = this.db
      .prepare(
        `SELECT id, category_id, name, description, price_kurus, is_available, sort_order
         FROM menu_items
         ORDER BY sort_order ASC, id ASC`,
      )
      .all() as unknown as MenuItemRow[];

    const itemsByCategory = new Map<string, MenuItemDto[]>();
    for (const row of items) {
      const list = itemsByCategory.get(row.category_id) ?? [];
      list.push(mapMenuItem(row));
      itemsByCategory.set(row.category_id, list);
    }

    return categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      sortOrder: Number(cat.sort_order),
      items: itemsByCategory.get(cat.id) ?? [],
    }));
  }

  setItemAvailability(itemId: string, isAvailable: boolean): MenuItemDto {
    const result = this.db
      .prepare('UPDATE menu_items SET is_available = ? WHERE id = ?')
      .run(isAvailable ? 1 : 0, itemId);

    if (result.changes === 0) {
      throw new AppError(404, ERROR_CODES.ITEM_NOT_FOUND, 'Menü ürünü bulunamadı.');
    }

    const row = this.db
      .prepare(
        `SELECT id, category_id, name, description, price_kurus, is_available, sort_order
         FROM menu_items
         WHERE id = ?`,
      )
      .get(itemId) as unknown as MenuItemRow | undefined;

    if (!row) {
      throw new AppError(404, ERROR_CODES.ITEM_NOT_FOUND, 'Menü ürünü bulunamadı.');
    }

    return mapMenuItem(row);
  }
}
