import {
  ERROR_CODES,
  type ApiErrorResponse,
  type ClaimTableResponse,
  type CreateOrderInput,
  type CustomerSessionState,
  type ErrorCode,
  type JoinTableResponse,
  type MenuCategoryDto,
  type MenuItemDto,
  type OrderDto,
  type StaffDashboardResponse,
  type StaffLoginResponse,
  type StaffUserDto,
  type TablePublic,
} from '@ayayogi/shared';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;

  constructor(status: number, code: ErrorCode, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
    });
  } catch {
    throw new ApiClientError(
      0,
      ERROR_CODES.INTERNAL_ERROR,
      'Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.',
    );
  }

  const text = await response.text();
  let parsed: unknown = null;
  if (text.length > 0) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const apiErr = parsed as ApiErrorResponse | null;
    const code = apiErr?.error?.code ?? ERROR_CODES.INTERNAL_ERROR;
    const message =
      apiErr?.error?.message ?? 'İşlem sırasında beklenmeyen bir hata oluştu.';
    throw new ApiClientError(response.status, code, message);
  }

  return parsed as T;
}

export async function fetchTables(): Promise<TablePublic[]> {
  const data = await request<{ tables: TablePublic[] }>('/api/tables');
  return data.tables;
}

export async function fetchMenu(): Promise<MenuCategoryDto[]> {
  const data = await request<{ categories: MenuCategoryDto[] }>('/api/menu');
  return data.categories;
}

export function claimTable(tableId: string): Promise<ClaimTableResponse> {
  return request<ClaimTableResponse>(
    `/api/tables/${encodeURIComponent(tableId)}/claim`,
    { method: 'POST' },
  );
}

export function joinTable(
  tableId: string,
  joinCode: string,
): Promise<JoinTableResponse> {
  return request<JoinTableResponse>(
    `/api/tables/${encodeURIComponent(tableId)}/join`,
    {
      method: 'POST',
      body: JSON.stringify({ joinCode }),
    },
  );
}

export async function fetchCurrentSession(
  sessionToken: string,
): Promise<CustomerSessionState> {
  const data = await request<{ session: CustomerSessionState }>(
    '/api/sessions/current',
    {
      headers: { 'X-Session-Token': sessionToken },
    },
  );
  return data.session;
}

export function leaveCurrentSession(
  sessionToken: string,
): Promise<{ ok: boolean; tableId: string }> {
  return request<{ ok: boolean; tableId: string }>(
    '/api/sessions/current/leave',
    {
      method: 'POST',
      headers: { 'X-Session-Token': sessionToken },
    },
  );
}

export async function createOrder(
  sessionToken: string,
  input: CreateOrderInput,
): Promise<OrderDto> {
  const data = await request<{ order: OrderDto }>('/api/sessions/current/orders', {
    method: 'POST',
    headers: { 'X-Session-Token': sessionToken },
    body: JSON.stringify(input),
  });
  return data.order;
}

export function staffLogin(
  username: string,
  password: string,
): Promise<StaffLoginResponse> {
  return request<StaffLoginResponse>('/api/staff/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function fetchStaffMe(token: string): Promise<StaffUserDto> {
  const data = await request<{ user: StaffUserDto }>('/api/staff/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data.user;
}

export function fetchStaffDashboard(token: string): Promise<StaffDashboardResponse> {
  return request<StaffDashboardResponse>('/api/staff/dashboard', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function updateOrderStatus(
  token: string,
  orderId: string,
  status: 'preparing' | 'delivered',
): Promise<OrderDto> {
  const data = await request<{ order: OrderDto }>(
    `/api/staff/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    },
  );
  return data.order;
}

export function releaseTable(
  token: string,
  tableId: string,
): Promise<{ ok: boolean; tableId: string }> {
  return request<{ ok: boolean; tableId: string }>(
    `/api/staff/tables/${encodeURIComponent(tableId)}/release`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    },
  );
}

export async function updateMenuAvailability(
  token: string,
  itemId: string,
  isAvailable: boolean,
): Promise<MenuItemDto> {
  const data = await request<{ item: MenuItemDto }>(
    `/api/staff/menu/items/${encodeURIComponent(itemId)}/availability`,
    {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ isAvailable }),
    },
  );
  return data.item;
}
