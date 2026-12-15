import type { DatabaseSync } from 'node:sqlite';
import {
  ERROR_CODES,
  type CustomerSessionState,
  type TablePublic,
  type TableStatus,
  type TableZone,
} from '@ayayogi/shared';
import { runImmediateTransaction } from '../db/database.js';
import { AppError } from '../errors.js';
import type { OrderRepository } from './orderRepo.js';

export interface SessionRecord {
  id: string;
  tableId: string;
  joinCode: string;
  sessionToken: string;
  status: 'active' | 'closed';
  openedAt: string;
}

interface SessionRow {
  id: string;
  table_id: string;
  join_code: string;
  session_token: string;
  status: 'active' | 'closed';
  opened_at: string;
}

interface TableRow {
  id: string;
  name: string;
  zone: TableZone;
  capacity: number;
  status: TableStatus;
  sort_order: number;
}

function mapSessionRow(row: SessionRow): SessionRecord {
  return {
    id: row.id,
    tableId: row.table_id,
    joinCode: row.join_code,
    sessionToken: row.session_token,
    status: row.status,
    openedAt: row.opened_at,
  };
}

export class SessionRepository {
  constructor(
    private readonly db: DatabaseSync,
    private readonly orderRepo: OrderRepository,
  ) {}

  findSessionByToken(token: string): SessionRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, table_id, join_code, session_token, status, opened_at
         FROM table_sessions
         WHERE session_token = ?`,
      )
      .get(token) as unknown as SessionRow | undefined;

    return row ? mapSessionRow(row) : null;
  }

  findActiveSessionByTableId(tableId: string): SessionRecord | null {
    const row = this.db
      .prepare(
        `SELECT ts.id, ts.table_id, ts.join_code, ts.session_token, ts.status, ts.opened_at
         FROM tables t
         INNER JOIN table_sessions ts ON t.current_session_id = ts.id
         WHERE t.id = ? AND t.status = 'occupied' AND ts.status = 'active'`,
      )
      .get(tableId) as unknown as SessionRow | undefined;

    return row ? mapSessionRow(row) : null;
  }

  getCustomerSessionState(sessionId: string): CustomerSessionState {
    const session = this.db
      .prepare(
        `SELECT id, table_id, join_code, session_token, status, opened_at
         FROM table_sessions
         WHERE id = ?`,
      )
      .get(sessionId) as unknown as SessionRow | undefined;

    if (!session) {
      throw new AppError(401, ERROR_CODES.SESSION_INVALID, 'Masa oturumu geçersiz.');
    }
    if (session.status !== 'active') {
      throw new AppError(
        410,
        ERROR_CODES.SESSION_CLOSED,
        'Bu masa oturumu kapatılmıştır.',
      );
    }

    const tableRow = this.db
      .prepare(
        `SELECT id, name, zone, capacity, status, sort_order
         FROM tables
         WHERE id = ?`,
      )
      .get(session.table_id) as unknown as TableRow | undefined;

    if (!tableRow) {
      throw new AppError(404, ERROR_CODES.TABLE_NOT_FOUND, 'Masa bulunamadı.');
    }

    const table: TablePublic = {
      id: tableRow.id,
      name: tableRow.name,
      zone: tableRow.zone,
      capacity: tableRow.capacity,
      status: tableRow.status,
      sortOrder: tableRow.sort_order,
    };

    const orders = this.orderRepo.listOrdersBySessionId(session.id);
    const totalKurus = orders.reduce((sum, o) => sum + o.totalKurus, 0);

    return {
      sessionId: session.id,
      table,
      joinCode: session.join_code,
      openedAt: session.opened_at,
      orders,
      totalKurus,
    };
  }

  leaveSessionAtomic(sessionId: string): { sessionId: string; tableId: string } {
    return runImmediateTransaction(this.db, () => {
      const session = this.db
        .prepare(
          `SELECT id, table_id, status
           FROM table_sessions
           WHERE id = ?`,
        )
        .get(sessionId) as unknown as
        | { id: string; table_id: string; status: 'active' | 'closed' }
        | undefined;

      if (!session || session.status !== 'active') {
        throw new AppError(
          410,
          ERROR_CODES.SESSION_CLOSED,
          'Bu masa oturumu zaten kapatılmış.',
        );
      }

      const orderCountRow = this.db
        .prepare('SELECT COUNT(*) AS count FROM orders WHERE session_id = ?')
        .get(sessionId) as unknown as { count: number };

      if (Number(orderCountRow.count) > 0) {
        throw new AppError(
          409,
          ERROR_CODES.CANNOT_LEAVE_WITH_ORDERS,
          'Sipariş verilmiş masadan ayrılamazsınız; lütfen personelden destek isteyin.',
        );
      }

      const closedAt = new Date().toISOString();

      this.db
        .prepare(
          `UPDATE tables
           SET status = 'available', current_session_id = NULL
           WHERE id = ? AND current_session_id = ?`,
        )
        .run(session.table_id, session.id);

      this.db
        .prepare(
          `UPDATE table_sessions
           SET status = 'closed', closed_at = ?, close_reason = 'customer_left'
           WHERE id = ?`,
        )
        .run(closedAt, session.id);

      return { sessionId: session.id, tableId: session.table_id };
    });
  }
}
