import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  ERROR_CODES,
  type TablePublic,
  type TableStaffView,
  type TableStatus,
  type TableZone,
} from '@ayayogi/shared';
import { runImmediateTransaction } from '../db/database.js';
import { AppError } from '../errors.js';

interface TableRow {
  id: string;
  name: string;
  zone: TableZone;
  capacity: number;
  status: TableStatus;
  current_session_id: string | null;
  sort_order: number;
}

interface StaffTableJoinRow extends TableRow {
  session_id: string | null;
  join_code: string | null;
  opened_at: string | null;
  order_count: number;
  total_kurus: number;
}

function mapTablePublic(row: TableRow): TablePublic {
  return {
    id: row.id,
    name: row.name,
    zone: row.zone,
    capacity: row.capacity,
    status: row.status,
    sortOrder: row.sort_order,
  };
}

export class TableRepository {
  constructor(private readonly db: DatabaseSync) {}

  listPublicTables(): TablePublic[] {
    const rows = this.db
      .prepare(
        `SELECT id, name, zone, capacity, status, current_session_id, sort_order
         FROM tables
         ORDER BY sort_order ASC, id ASC`,
      )
      .all() as unknown as TableRow[];

    return rows.map(mapTablePublic);
  }

  findTableById(tableId: string): TablePublic | null {
    const row = this.db
      .prepare(
        `SELECT id, name, zone, capacity, status, current_session_id, sort_order
         FROM tables
         WHERE id = ?`,
      )
      .get(tableId) as unknown as TableRow | undefined;

    return row ? mapTablePublic(row) : null;
  }

  listStaffTables(): TableStaffView[] {
    const rows = this.db
      .prepare(
        `SELECT
           t.id,
           t.name,
           t.zone,
           t.capacity,
           t.status,
           t.current_session_id,
           t.sort_order,
           ts.id AS session_id,
           ts.join_code,
           ts.opened_at,
           COALESCE(COUNT(o.id), 0) AS order_count,
           COALESCE(SUM(o.total_kurus), 0) AS total_kurus
         FROM tables t
         LEFT JOIN table_sessions ts
           ON t.current_session_id = ts.id AND ts.status = 'active'
         LEFT JOIN orders o
           ON o.session_id = ts.id
         GROUP BY t.id
         ORDER BY t.sort_order ASC, t.id ASC`,
      )
      .all() as unknown as StaffTableJoinRow[];

    return rows.map((row) => ({
      ...mapTablePublic(row),
      activeSession:
        row.session_id && row.join_code && row.opened_at
          ? {
              id: row.session_id,
              tableId: row.id,
              joinCode: row.join_code,
              openedAt: row.opened_at,
              orderCount: Number(row.order_count),
              totalKurus: Number(row.total_kurus),
            }
          : null,
    }));
  }

  claimTableAtomic(tableId: string): {
    sessionId: string;
    sessionToken: string;
    joinCode: string;
    openedAt: string;
  } {
    return runImmediateTransaction(this.db, () => {
      const table = this.db
        .prepare('SELECT id, status FROM tables WHERE id = ?')
        .get(tableId) as unknown as { id: string; status: TableStatus } | undefined;

      if (!table) {
        throw new AppError(404, ERROR_CODES.TABLE_NOT_FOUND, 'Masa bulunamadı.');
      }

      if (table.status !== 'available') {
        throw new AppError(
          409,
          ERROR_CODES.TABLE_ALREADY_OCCUPIED,
          'Bu masa az önce başka biri tarafından seçildi.',
        );
      }

      const sessionId = randomUUID();
      const joinCode = String(randomInt(0, 10000)).padStart(4, '0');
      const sessionToken = randomBytes(32).toString('hex');
      const openedAt = new Date().toISOString();

      this.db
        .prepare(
          `INSERT INTO table_sessions (id, table_id, join_code, session_token, status, opened_at)
           VALUES (?, ?, ?, ?, 'active', ?)`,
        )
        .run(sessionId, tableId, joinCode, sessionToken, openedAt);

      const updateResult = this.db
        .prepare(
          `UPDATE tables
           SET status = 'occupied', current_session_id = ?
           WHERE id = ? AND status = 'available'`,
        )
        .run(sessionId, tableId);

      if (updateResult.changes === 0) {
        throw new AppError(
          409,
          ERROR_CODES.TABLE_ALREADY_OCCUPIED,
          'Bu masa az önce başka biri tarafından seçildi.',
        );
      }

      return { sessionId, sessionToken, joinCode, openedAt };
    });
  }

  releaseTableAtomic(
    tableId: string,
    staffId: string,
  ): { closedSessionId: string; tableId: string } {
    return runImmediateTransaction(this.db, () => {
      const table = this.db
        .prepare('SELECT id, status, current_session_id FROM tables WHERE id = ?')
        .get(tableId) as unknown as
        | { id: string; status: TableStatus; current_session_id: string | null }
        | undefined;

      if (!table) {
        throw new AppError(404, ERROR_CODES.TABLE_NOT_FOUND, 'Masa bulunamadı.');
      }

      if (table.status !== 'occupied' || !table.current_session_id) {
        throw new AppError(
          409,
          ERROR_CODES.TABLE_NOT_OCCUPIED,
          'Bu masa zaten müsait durumda.',
        );
      }

      const closedSessionId = table.current_session_id;
      const closedAt = new Date().toISOString();

      this.db
        .prepare(`UPDATE tables SET status = 'available', current_session_id = NULL WHERE id = ?`)
        .run(tableId);

      this.db
        .prepare(
          `UPDATE table_sessions
           SET status = 'closed', closed_at = ?, closed_by_staff_id = ?, close_reason = 'staff_released'
           WHERE id = ?`,
        )
        .run(closedAt, staffId, closedSessionId);

      return { closedSessionId, tableId };
    });
  }
}
