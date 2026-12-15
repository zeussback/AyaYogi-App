import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  canTransitionOrderStatus,
  ERROR_CODES,
  ORDER_STATUS_TRANSITIONS,
  type CreateOrderInput,
  type OrderDto,
  type OrderItemDto,
  type OrderStatus,
  type StaffRole,
} from '@ayayogi/shared';
import { runImmediateTransaction } from '../db/database.js';
import { AppError } from '../errors.js';

interface OrderRow {
  id: string;
  session_id: string;
  table_id: string;
  table_name: string;
  status: OrderStatus;
  note: string;
  total_kurus: number;
  created_at: string;
  updated_at: string;
}

interface OrderItemRow {
  id: string;
  order_id: string;
  menu_item_id: string;
  item_name_snapshot: string;
  unit_price_kurus: number;
  quantity: number;
}

interface MenuItemLookupRow {
  id: string;
  name: string;
  price_kurus: number;
  is_available: number;
}

export class OrderRepository {
  constructor(private readonly db: DatabaseSync) {}

  private hydrateOrders(orderRows: OrderRow[]): OrderDto[] {
    if (orderRows.length === 0) {
      return [];
    }

    const placeholders = orderRows.map(() => '?').join(', ');
    const itemRows = this.db
      .prepare(
        `SELECT id, order_id, menu_item_id, item_name_snapshot, unit_price_kurus, quantity
         FROM order_items
         WHERE order_id IN (${placeholders})
         ORDER BY rowid ASC`,
      )
      .all(...orderRows.map((o) => o.id)) as unknown as OrderItemRow[];

    const itemsByOrderId = new Map<string, OrderItemDto[]>();
    for (const row of itemRows) {
      const list = itemsByOrderId.get(row.order_id) ?? [];
      list.push({
        id: row.id,
        menuItemId: row.menu_item_id,
        name: row.item_name_snapshot,
        unitPriceKurus: Number(row.unit_price_kurus),
        quantity: Number(row.quantity),
      });
      itemsByOrderId.set(row.order_id, list);
    }

    return orderRows.map((row) => ({
      id: row.id,
      sessionId: row.session_id,
      tableId: row.table_id,
      tableName: row.table_name,
      status: row.status,
      note: row.note,
      totalKurus: Number(row.total_kurus),
      items: itemsByOrderId.get(row.id) ?? [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  private getOrderByIdOrThrow(orderId: string): OrderDto {
    const row = this.db
      .prepare(
        `SELECT o.id, o.session_id, o.table_id, t.name AS table_name, o.status, o.note, o.total_kurus, o.created_at, o.updated_at
         FROM orders o
         INNER JOIN tables t ON t.id = o.table_id
         WHERE o.id = ?`,
      )
      .get(orderId) as unknown as OrderRow | undefined;

    if (!row) {
      throw new AppError(404, ERROR_CODES.ORDER_NOT_FOUND, 'Sipariş bulunamadı.');
    }

    const hydrated = this.hydrateOrders([row])[0];
    if (!hydrated) {
      throw new AppError(404, ERROR_CODES.ORDER_NOT_FOUND, 'Sipariş bulunamadı.');
    }
    return hydrated;
  }

  listOrdersBySessionId(sessionId: string): OrderDto[] {
    const rows = this.db
      .prepare(
        `SELECT o.id, o.session_id, o.table_id, t.name AS table_name, o.status, o.note, o.total_kurus, o.created_at, o.updated_at
         FROM orders o
         INNER JOIN tables t ON t.id = o.table_id
         WHERE o.session_id = ?
         ORDER BY o.created_at DESC, o.rowid DESC`,
      )
      .all(sessionId) as unknown as OrderRow[];

    return this.hydrateOrders(rows);
  }

  listActiveOrders(): OrderDto[] {
    const rows = this.db
      .prepare(
        `SELECT o.id, o.session_id, o.table_id, t.name AS table_name, o.status, o.note, o.total_kurus, o.created_at, o.updated_at
         FROM orders o
         INNER JOIN table_sessions ts ON ts.id = o.session_id
         INNER JOIN tables t ON t.id = o.table_id
         WHERE ts.status = 'active'
         ORDER BY o.created_at DESC, o.rowid DESC`,
      )
      .all() as unknown as OrderRow[];

    return this.hydrateOrders(rows);
  }

  createOrderAtomic(sessionId: string, input: CreateOrderInput): OrderDto {
    return runImmediateTransaction(this.db, () => {
      const session = this.db
        .prepare('SELECT id, table_id, status FROM table_sessions WHERE id = ?')
        .get(sessionId) as unknown as
        | { id: string; table_id: string; status: 'active' | 'closed' }
        | undefined;

      if (!session || session.status !== 'active') {
        throw new AppError(
          410,
          ERROR_CODES.SESSION_CLOSED,
          'Masa oturumu kapatıldığı için sipariş verilemez.',
        );
      }

      const table = this.db
        .prepare('SELECT id, name FROM tables WHERE id = ?')
        .get(session.table_id) as unknown as { id: string; name: string } | undefined;

      if (!table) {
        throw new AppError(404, ERROR_CODES.TABLE_NOT_FOUND, 'Masa bulunamadı.');
      }

      const lookupMenuItem = this.db.prepare(
        'SELECT id, name, price_kurus, is_available FROM menu_items WHERE id = ?',
      );

      let totalKurus = 0;
      const preparedItems: Array<{
        id: string;
        menuItemId: string;
        name: string;
        unitPriceKurus: number;
        quantity: number;
      }> = [];

      for (const reqItem of input.items) {
        const menuItem = lookupMenuItem.get(reqItem.menuItemId) as unknown as
          | MenuItemLookupRow
          | undefined;

        if (!menuItem) {
          throw new AppError(
            404,
            ERROR_CODES.ITEM_NOT_FOUND,
            `Menü ürünü bulunamadı: ${reqItem.menuItemId}`,
          );
        }

        if (menuItem.is_available !== 1) {
          throw new AppError(
            409,
            ERROR_CODES.ITEM_UNAVAILABLE,
            `"${menuItem.name}" şu anda tükendiği için sipariş edilemez.`,
          );
        }

        const unitPriceKurus = Number(menuItem.price_kurus);
        totalKurus += unitPriceKurus * reqItem.quantity;

        preparedItems.push({
          id: randomUUID(),
          menuItemId: menuItem.id,
          name: menuItem.name,
          unitPriceKurus,
          quantity: reqItem.quantity,
        });
      }

      const orderId = randomUUID();
      const now = new Date().toISOString();

      this.db
        .prepare(
          `INSERT INTO orders (id, session_id, table_id, status, note, total_kurus, created_at, updated_at)
           VALUES (?, ?, ?, 'new', ?, ?, ?, ?)`,
        )
        .run(orderId, session.id, session.table_id, input.note, totalKurus, now, now);

      const insertOrderItem = this.db.prepare(
        `INSERT INTO order_items (id, order_id, menu_item_id, item_name_snapshot, unit_price_kurus, quantity)
         VALUES (?, ?, ?, ?, ?, ?)`,
      );

      for (const item of preparedItems) {
        insertOrderItem.run(
          item.id,
          orderId,
          item.menuItemId,
          item.name,
          item.unitPriceKurus,
          item.quantity,
        );
      }

      return {
        id: orderId,
        sessionId: session.id,
        tableId: session.table_id,
        tableName: table.name,
        status: 'new',
        note: input.note,
        totalKurus,
        items: preparedItems,
        createdAt: now,
        updatedAt: now,
      };
    });
  }

  updateOrderStatusAtomic(
    orderId: string,
    role: StaffRole,
    nextStatus: 'preparing' | 'delivered',
  ): OrderDto {
    return runImmediateTransaction(this.db, () => {
      const existing = this.db
        .prepare('SELECT id, status FROM orders WHERE id = ?')
        .get(orderId) as unknown as { id: string; status: OrderStatus } | undefined;

      if (!existing) {
        throw new AppError(404, ERROR_CODES.ORDER_NOT_FOUND, 'Sipariş bulunamadı.');
      }

      const allowedTransitions = ORDER_STATUS_TRANSITIONS[existing.status];
      if (!allowedTransitions.includes(nextStatus)) {
        throw new AppError(
          409,
          ERROR_CODES.INVALID_ORDER_STATUS_TRANSITION,
          `Sipariş "${existing.status}" durumundan "${nextStatus}" durumuna geçirilemez.`,
        );
      }

      if (!canTransitionOrderStatus(role, existing.status, nextStatus)) {
        throw new AppError(
          403,
          ERROR_CODES.FORBIDDEN,
          'Bu sipariş durumu değişikliği için yetkiniz yok.',
        );
      }

      const updatedAt = new Date().toISOString();
      this.db
        .prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?')
        .run(nextStatus, updatedAt, orderId);

      return this.getOrderByIdOrThrow(orderId);
    });
  }
}
