export const TABLE_ZONES = ['beach', 'restaurant', 'terrace'] as const;
export type TableZone = (typeof TABLE_ZONES)[number];

export const TABLE_ZONE_LABELS: Record<TableZone, string> = {
  beach: 'Plaj / Şezlong',
  restaurant: 'Restoran',
  terrace: 'Teras',
};

export const TABLE_STATUSES = ['available', 'occupied'] as const;
export type TableStatus = (typeof TABLE_STATUSES)[number];

export const TABLE_STATUS_LABELS: Record<TableStatus, string> = {
  available: 'Müsait',
  occupied: 'Dolu',
};

export const ORDER_STATUSES = ['new', 'preparing', 'delivered'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Yeni',
  preparing: 'Hazırlanıyor',
  delivered: 'Teslim Edildi',
};

export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  new: ['preparing'],
  preparing: ['delivered'],
  delivered: [],
};

export const STAFF_ROLES = ['admin', 'waiter', 'kitchen'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  admin: 'Yönetici',
  waiter: 'Garson',
  kitchen: 'Mutfak',
};

export const SESSION_CLOSE_REASONS = ['customer_left', 'staff_released'] as const;
export type SessionCloseReason = (typeof SESSION_CLOSE_REASONS)[number];

export const ERROR_CODES = {
  TABLE_NOT_FOUND: 'TABLE_NOT_FOUND',
  TABLE_ALREADY_OCCUPIED: 'TABLE_ALREADY_OCCUPIED',
  TABLE_NOT_OCCUPIED: 'TABLE_NOT_OCCUPIED',
  INVALID_JOIN_CODE: 'INVALID_JOIN_CODE',
  TOO_MANY_ATTEMPTS: 'TOO_MANY_ATTEMPTS',
  SESSION_REQUIRED: 'SESSION_REQUIRED',
  SESSION_INVALID: 'SESSION_INVALID',
  SESSION_CLOSED: 'SESSION_CLOSED',
  CANNOT_LEAVE_WITH_ORDERS: 'CANNOT_LEAVE_WITH_ORDERS',
  ITEM_NOT_FOUND: 'ITEM_NOT_FOUND',
  ITEM_UNAVAILABLE: 'ITEM_UNAVAILABLE',
  ORDER_NOT_FOUND: 'ORDER_NOT_FOUND',
  INVALID_ORDER_STATUS_TRANSITION: 'INVALID_ORDER_STATUS_TRANSITION',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export function canReleaseTable(role: StaffRole): boolean {
  return role === 'admin' || role === 'waiter';
}

export function canManageMenuAvailability(role: StaffRole): boolean {
  return role === 'admin';
}

export function canTransitionOrderStatus(
  role: StaffRole,
  from: OrderStatus,
  to: OrderStatus,
): boolean {
  const allowedNext = ORDER_STATUS_TRANSITIONS[from];
  if (!allowedNext.includes(to)) {
    return false;
  }

  if (role === 'kitchen') {
    return from === 'new' && to === 'preparing';
  }

  return role === 'waiter' || role === 'admin';
}
