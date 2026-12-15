import { describe, expect, it } from 'vitest';
import {
  canManageMenuAvailability,
  canReleaseTable,
  canTransitionOrderStatus,
  createOrderSchema,
  formatKurus,
  joinTableSchema,
  staffLoginSchema,
  updateMenuAvailabilitySchema,
  updateOrderStatusSchema,
  wsClientMessageSchema,
} from './index.js';

describe('formatKurus', () => {
  it('formats zero and sub-lira amounts correctly', () => {
    expect(formatKurus(0)).toBe('₺0,00');
    expect(formatKurus(5)).toBe('₺0,05');
    expect(formatKurus(75)).toBe('₺0,75');
  });

  it('formats regular and thousand-separated amounts deterministically', () => {
    expect(formatKurus(18500)).toBe('₺185,00');
    expect(formatKurus(125050)).toBe('₺1.250,50');
    expect(formatKurus(1000000)).toBe('₺10.000,00');
  });

  it('handles negative amounts and rejects non-finite numbers', () => {
    expect(formatKurus(-2550)).toBe('-₺25,50');
    expect(() => formatKurus(Number.NaN)).toThrow(RangeError);
    expect(() => formatKurus(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe('RBAC helpers', () => {
  it('allows only admin and waiter to release tables', () => {
    expect(canReleaseTable('admin')).toBe(true);
    expect(canReleaseTable('waiter')).toBe(true);
    expect(canReleaseTable('kitchen')).toBe(false);
  });

  it('allows only admin to manage menu availability', () => {
    expect(canManageMenuAvailability('admin')).toBe(true);
    expect(canManageMenuAvailability('waiter')).toBe(false);
    expect(canManageMenuAvailability('kitchen')).toBe(false);
  });

  it('enforces valid order status transitions per role', () => {
    expect(canTransitionOrderStatus('kitchen', 'new', 'preparing')).toBe(true);
    expect(canTransitionOrderStatus('kitchen', 'preparing', 'delivered')).toBe(false);
    expect(canTransitionOrderStatus('kitchen', 'new', 'delivered')).toBe(false);

    expect(canTransitionOrderStatus('waiter', 'new', 'preparing')).toBe(true);
    expect(canTransitionOrderStatus('waiter', 'preparing', 'delivered')).toBe(true);
    expect(canTransitionOrderStatus('waiter', 'delivered', 'preparing')).toBe(false);

    expect(canTransitionOrderStatus('admin', 'new', 'preparing')).toBe(true);
    expect(canTransitionOrderStatus('admin', 'preparing', 'delivered')).toBe(true);
    expect(canTransitionOrderStatus('admin', 'new', 'delivered')).toBe(false);
  });
});

describe('Zod schemas', () => {
  it('validates 4-digit join codes', () => {
    expect(joinTableSchema.safeParse({ joinCode: '0482' }).success).toBe(true);
    expect(joinTableSchema.safeParse({ joinCode: '482' }).success).toBe(false);
    expect(joinTableSchema.safeParse({ joinCode: '482a' }).success).toBe(false);
  });

  it('validates createOrderSchema and trims default note', () => {
    const valid = createOrderSchema.safeParse({
      items: [{ menuItemId: 'item-1', quantity: 2 }],
      note: '  Buzsuz olsun  ',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.note).toBe('Buzsuz olsun');
    }

    const withDefaultNote = createOrderSchema.safeParse({
      items: [{ menuItemId: 'item-1', quantity: 1 }],
    });
    expect(withDefaultNote.success).toBe(true);
    if (withDefaultNote.success) {
      expect(withDefaultNote.data.note).toBe('');
    }

    expect(createOrderSchema.safeParse({ items: [] }).success).toBe(false);
    expect(
      createOrderSchema.safeParse({
        items: [{ menuItemId: 'item-1', quantity: 0 }],
      }).success,
    ).toBe(false);
  });

  it('validates staff, menu, and websocket schemas', () => {
    expect(updateOrderStatusSchema.safeParse({ status: 'preparing' }).success).toBe(true);
    expect(updateOrderStatusSchema.safeParse({ status: 'new' }).success).toBe(false);
    expect(updateMenuAvailabilitySchema.safeParse({ isAvailable: false }).success).toBe(true);
    expect(staffLoginSchema.safeParse({ username: 'yonetici', password: '123' }).success).toBe(
      true,
    );
    expect(staffLoginSchema.safeParse({ username: '   ', password: '123' }).success).toBe(false);

    expect(wsClientMessageSchema.safeParse({ type: 'subscribe:public' }).success).toBe(true);
    expect(
      wsClientMessageSchema.safeParse({
        type: 'subscribe:session',
        sessionToken: 'tok_123',
      }).success,
    ).toBe(true);
    expect(
      wsClientMessageSchema.safeParse({ type: 'subscribe:staff', token: 'jwt_123' }).success,
    ).toBe(true);
    expect(wsClientMessageSchema.safeParse({ type: 'ping' }).success).toBe(true);
    expect(wsClientMessageSchema.safeParse({ type: 'unknown' }).success).toBe(false);
  });
});
