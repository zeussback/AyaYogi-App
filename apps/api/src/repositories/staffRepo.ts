import type { DatabaseSync } from 'node:sqlite';
import type { StaffRole, StaffUserDto } from '@ayayogi/shared';

interface StaffRow {
  id: string;
  username: string;
  display_name: string;
  password_hash: string;
  role: StaffRole;
  is_active: number;
}

export interface StaffAuthRecord extends StaffUserDto {
  passwordHash: string;
  isActive: boolean;
}

export class StaffRepository {
  constructor(private readonly db: DatabaseSync) {}

  findByUsername(username: string): StaffAuthRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, username, display_name, password_hash, role, is_active
         FROM staff_users
         WHERE username = ?`,
      )
      .get(username) as unknown as StaffRow | undefined;

    if (!row) {
      return null;
    }

    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      passwordHash: row.password_hash,
      role: row.role,
      isActive: row.is_active === 1,
    };
  }

  findActiveById(id: string): StaffUserDto | null {
    const row = this.db
      .prepare(
        `SELECT id, username, display_name, role, is_active
         FROM staff_users
         WHERE id = ? AND is_active = 1`,
      )
      .get(id) as unknown as Omit<StaffRow, 'password_hash'> | undefined;

    if (!row) {
      return null;
    }

    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      role: row.role,
    };
  }
}
