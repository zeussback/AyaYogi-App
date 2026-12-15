import type {
  ErrorCode,
  OrderStatus,
  SessionCloseReason,
  StaffRole,
  TableStatus,
  TableZone,
} from './constants.js';

export interface ApiErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
    details?: unknown;
  };
}

export interface TablePublic {
  id: string;
  name: string;
  zone: TableZone;
  capacity: number;
  status: TableStatus;
  sortOrder: number;
}

export interface TableSessionSummary {
  id: string;
  tableId: string;
  joinCode: string;
  openedAt: string;
  orderCount: number;
  totalKurus: number;
}

export interface TableStaffView extends TablePublic {
  activeSession: TableSessionSummary | null;
}

export interface MenuItemDto {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  priceKurus: number;
  isAvailable: boolean;
  sortOrder: number;
}

export interface MenuCategoryDto {
  id: string;
  name: string;
  sortOrder: number;
  items: MenuItemDto[];
}

export interface OrderItemDto {
  id: string;
  menuItemId: string;
  name: string;
  unitPriceKurus: number;
  quantity: number;
}

export interface OrderDto {
  id: string;
  sessionId: string;
  tableId: string;
  tableName: string;
  status: OrderStatus;
  note: string;
  totalKurus: number;
  items: OrderItemDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CustomerSessionState {
  sessionId: string;
  table: TablePublic;
  joinCode: string;
  openedAt: string;
  orders: OrderDto[];
  totalKurus: number;
}

export interface ClaimTableResponse {
  sessionToken: string;
  session: CustomerSessionState;
}

export interface JoinTableResponse {
  sessionToken: string;
  session: CustomerSessionState;
}

export interface StaffUserDto {
  id: string;
  username: string;
  displayName: string;
  role: StaffRole;
}

export interface StaffLoginResponse {
  token: string;
  user: StaffUserDto;
}

export interface StaffDashboardResponse {
  tables: TableStaffView[];
  orders: OrderDto[];
}

export type WsServerEvent =
  | { type: 'tables:updated'; tables: TablePublic[] }
  | { type: 'menu:updated'; item: MenuItemDto }
  | { type: 'order:created'; order: OrderDto }
  | { type: 'order:updated'; order: OrderDto }
  | { type: 'session:closed'; sessionId: string; tableId: string; reason: SessionCloseReason }
  | { type: 'subscribed'; channel: 'public' | 'session' | 'staff' }
  | { type: 'error'; code: ErrorCode; message: string }
  | { type: 'pong' };
