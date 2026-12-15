import { afterEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import WebSocket from 'ws';
import {
  ERROR_CODES,
  type ClaimTableResponse,
  type CustomerSessionState,
  type JoinTableResponse,
  type MenuCategoryDto,
  type OrderDto,
  type StaffDashboardResponse,
  type StaffLoginResponse,
  type TablePublic,
  type WsClientMessage,
  type WsServerEvent,
} from '@ayayogi/shared';
import { buildApp } from './app.js';

interface TestWsClient {
  ws: WebSocket;
  events: WsServerEvent[];
  waitForEvent: (
    predicate: (event: WsServerEvent) => boolean,
    timeoutMs?: number,
  ) => Promise<WsServerEvent>;
  close: () => Promise<void>;
}

async function createWsClient(url: string): Promise<TestWsClient> {
  const ws = new WebSocket(url);
  const events: WsServerEvent[] = [];
  const waiters: Array<{
    predicate: (event: WsServerEvent) => boolean;
    resolve: (event: WsServerEvent) => void;
    reject: (err: Error) => void;
  }> = [];

  ws.on('message', (raw) => {
    const event = JSON.parse(String(raw)) as WsServerEvent;
    events.push(event);
    for (let i = waiters.length - 1; i >= 0; i--) {
      const waiter = waiters[i]!;
      if (waiter.predicate(event)) {
        waiters.splice(i, 1);
        waiter.resolve(event);
      }
    }
  });

  await new Promise<void>((resolve, reject) => {
    ws.once('open', () => resolve());
    ws.once('error', reject);
  });

  return {
    ws,
    events,
    waitForEvent(predicate, timeoutMs = 2000) {
      const existing = events.find(predicate);
      if (existing) {
        return Promise.resolve(existing);
      }
      return new Promise<WsServerEvent>((resolve, reject) => {
        const timer = setTimeout(() => {
          reject(new Error(`Timed out waiting for WS event after ${timeoutMs}ms`));
        }, timeoutMs);
        waiters.push({
          predicate,
          resolve: (ev) => {
            clearTimeout(timer);
            resolve(ev);
          },
          reject: (err) => {
            clearTimeout(timer);
            reject(err);
          },
        });
      });
    },
    async close() {
      if (ws.readyState === WebSocket.CLOSED) {
        return;
      }
      await new Promise<void>((resolve) => {
        ws.once('close', () => resolve());
        ws.close();
      });
    },
  };
}

function sendWs(client: TestWsClient, msg: WsClientMessage): void {
  client.ws.send(JSON.stringify(msg));
}

async function loginStaff(
  app: FastifyInstance,
  username: string,
  password: string,
): Promise<StaffLoginResponse> {
  const res = await app.inject({
    method: 'POST',
    url: '/api/staff/auth/login',
    payload: { username, password },
  });
  expect(res.statusCode).toBe(200);
  return res.json<StaffLoginResponse>();
}

describe('AyaYogi API Integration Tests', () => {
  const apps: FastifyInstance[] = [];
  const wsClients: TestWsClient[] = [];

  async function createTestApp() {
    const app = await buildApp({
      dbPath: ':memory:',
      jwtSecret: 'test-secret',
    });
    apps.push(app);
    return app;
  }

  afterEach(async () => {
    while (wsClients.length > 0) {
      const client = wsClients.pop()!;
      await client.close();
    }
    while (apps.length > 0) {
      const app = apps.pop()!;
      await app.close();
    }
  });

  it('serves health, 20 tables without sensitive fields, and 16 menu items across 4 categories', async () => {
    const app = await createTestApp();

    const health = await app.inject({ method: 'GET', url: '/api/health' });
    expect(health.statusCode).toBe(200);
    expect(health.json()).toEqual({ ok: true, service: 'ayayogi-api' });

    const tablesRes = await app.inject({ method: 'GET', url: '/api/tables' });
    expect(tablesRes.statusCode).toBe(200);
    const { tables } = tablesRes.json<{ tables: TablePublic[] }>();
    expect(tables).toHaveLength(20);
    expect(tables.filter((t) => t.zone === 'beach')).toHaveLength(8);
    expect(tables.filter((t) => t.zone === 'restaurant')).toHaveLength(8);
    expect(tables.filter((t) => t.zone === 'terrace')).toHaveLength(4);
    expect(tables[0]).not.toHaveProperty('joinCode');
    expect(tables[0]).not.toHaveProperty('currentSessionId');

    const menuRes = await app.inject({ method: 'GET', url: '/api/menu' });
    expect(menuRes.statusCode).toBe(200);
    const { categories } = menuRes.json<{ categories: MenuCategoryDto[] }>();
    expect(categories).toHaveLength(4);
    const totalItems = categories.reduce((sum, c) => sum + c.items.length, 0);
    expect(totalItems).toBe(16);
  });

  it('allows only 1 winner when 5 customers concurrently claim the same table', async () => {
    const app = await createTestApp();

    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        app.inject({ method: 'POST', url: '/api/tables/P1/claim' }),
      ),
    );

    const created = responses.filter((r) => r.statusCode === 201);
    const conflicts = responses.filter((r) => r.statusCode === 409);

    expect(created).toHaveLength(1);
    expect(conflicts).toHaveLength(4);

    for (const conflict of conflicts) {
      expect(conflict.json().error.code).toBe(ERROR_CODES.TABLE_ALREADY_OCCUPIED);
    }

    const claimData = created[0]!.json<ClaimTableResponse>();
    expect(claimData.sessionToken).toHaveLength(64);
    expect(claimData.session.joinCode).toMatch(/^\d{4}$/);
    expect(claimData.session.table.status).toBe('occupied');
  });

  it('supports joining an occupied table with 4-digit code and rate-limits brute-force attempts', async () => {
    const app = await createTestApp();

    const claimRes = await app.inject({ method: 'POST', url: '/api/tables/P2/claim' });
    expect(claimRes.statusCode).toBe(201);
    const claimed = claimRes.json<ClaimTableResponse>();
    const wrongCode = claimed.session.joinCode === '0000' ? '9999' : '0000';

    // 5 failed attempts return 401
    for (let i = 0; i < 5; i++) {
      const failRes = await app.inject({
        method: 'POST',
        url: '/api/tables/P2/join',
        payload: { joinCode: wrongCode },
      });
      expect(failRes.statusCode).toBe(401);
      expect(failRes.json().error.code).toBe(ERROR_CODES.INVALID_JOIN_CODE);
    }

    // 6th attempt triggers 429 even before checking code
    const blockedRes = await app.inject({
      method: 'POST',
      url: '/api/tables/P2/join',
      payload: { joinCode: claimed.session.joinCode },
    });
    expect(blockedRes.statusCode).toBe(429);
    expect(blockedRes.json().error.code).toBe(ERROR_CODES.TOO_MANY_ATTEMPTS);

    // Valid join from another IP succeeds and shares the exact sessionToken
    const joinRes = await app.inject({
      method: 'POST',
      url: '/api/tables/P2/join',
      remoteAddress: '10.0.0.2',
      payload: { joinCode: claimed.session.joinCode },
    });
    expect(joinRes.statusCode).toBe(200);
    const joined = joinRes.json<JoinTableResponse>();
    expect(joined.sessionToken).toBe(claimed.sessionToken);
    expect(joined.session.sessionId).toBe(claimed.session.sessionId);
  });

  it('allows leaving before orders, blocks leaving after orders', async () => {
    const app = await createTestApp();

    const claim1 = await app.inject({ method: 'POST', url: '/api/tables/R1/claim' });
    const token1 = claim1.json<ClaimTableResponse>().sessionToken;

    const leaveRes = await app.inject({
      method: 'POST',
      url: '/api/sessions/current/leave',
      headers: { 'x-session-token': token1 },
    });
    expect(leaveRes.statusCode).toBe(200);

    // Table R1 is available again and can be reclaimed
    const claim2 = await app.inject({ method: 'POST', url: '/api/tables/R1/claim' });
    expect(claim2.statusCode).toBe(201);
    const token2 = claim2.json<ClaimTableResponse>().sessionToken;

    // Place an order
    const orderRes = await app.inject({
      method: 'POST',
      url: '/api/sessions/current/orders',
      headers: { 'x-session-token': token2 },
      payload: {
        items: [{ menuItemId: 'item-limonata', quantity: 2 }],
        note: 'Az buzlu',
      },
    });
    expect(orderRes.statusCode).toBe(201);

    // Leaving now must fail with 409 CANNOT_LEAVE_WITH_ORDERS
    const blockedLeave = await app.inject({
      method: 'POST',
      url: '/api/sessions/current/leave',
      headers: { 'x-session-token': token2 },
    });
    expect(blockedLeave.statusCode).toBe(409);
    expect(blockedLeave.json().error.code).toBe(ERROR_CODES.CANNOT_LEAVE_WITH_ORDERS);
  });

  it('computes order total on server and rejects unavailable items', async () => {
    const app = await createTestApp();
    const admin = await loginStaff(app, 'yonetici', 'ayayogi2026');

    const claim = await app.inject({ method: 'POST', url: '/api/tables/T1/claim' });
    const sessionToken = claim.json<ClaimTableResponse>().sessionToken;

    // Place order with 2x limonata (14500) + 1x levrek (64000) = 93000
    const orderRes = await app.inject({
      method: 'POST',
      url: '/api/sessions/current/orders',
      headers: { 'x-session-token': sessionToken },
      payload: {
        items: [
          { menuItemId: 'item-limonata', quantity: 2 },
          { menuItemId: 'item-levrek', quantity: 1 },
        ],
      },
    });
    expect(orderRes.statusCode).toBe(201);
    const { order } = orderRes.json<{ order: OrderDto }>();
    expect(order.totalKurus).toBe(93000);
    expect(order.status).toBe('new');

    // Admin marks kalamar unavailable
    const markRes = await app.inject({
      method: 'PATCH',
      url: '/api/staff/menu/items/item-kalamar/availability',
      headers: { authorization: `Bearer ${admin.token}` },
      payload: { isAvailable: false },
    });
    expect(markRes.statusCode).toBe(200);

    // Customer ordering unavailable item gets 409 ITEM_UNAVAILABLE
    const failOrder = await app.inject({
      method: 'POST',
      url: '/api/sessions/current/orders',
      headers: { 'x-session-token': sessionToken },
      payload: {
        items: [{ menuItemId: 'item-kalamar', quantity: 1 }],
      },
    });
    expect(failOrder.statusCode).toBe(409);
    expect(failOrder.json().error.code).toBe(ERROR_CODES.ITEM_UNAVAILABLE);
  });

  it('enforces staff authentication and RBAC matrix across kitchen, waiter, and admin', async () => {
    const app = await createTestApp();

    // Unauthenticated access blocked
    const unauth = await app.inject({ method: 'GET', url: '/api/staff/dashboard' });
    expect(unauth.statusCode).toBe(401);

    const kitchen = await loginStaff(app, 'mutfak', 'mutfak2026');
    const waiter = await loginStaff(app, 'garson', 'garson2026');
    const admin = await loginStaff(app, 'yonetici', 'ayayogi2026');

    const claim = await app.inject({ method: 'POST', url: '/api/tables/P3/claim' });
    const sessionToken = claim.json<ClaimTableResponse>().sessionToken;

    const orderRes = await app.inject({
      method: 'POST',
      url: '/api/sessions/current/orders',
      headers: { 'x-session-token': sessionToken },
      payload: { items: [{ menuItemId: 'item-burger', quantity: 1 }] },
    });
    const orderId = orderRes.json<{ order: OrderDto }>().order.id;

    // Kitchen cannot jump new -> delivered (invalid transition -> 409)
    const invalidJump = await app.inject({
      method: 'PATCH',
      url: `/api/staff/orders/${orderId}/status`,
      headers: { authorization: `Bearer ${kitchen.token}` },
      payload: { status: 'delivered' },
    });
    expect(invalidJump.statusCode).toBe(409);
    expect(invalidJump.json().error.code).toBe(ERROR_CODES.INVALID_ORDER_STATUS_TRANSITION);

    // Kitchen can move new -> preparing
    const kitchenPrep = await app.inject({
      method: 'PATCH',
      url: `/api/staff/orders/${orderId}/status`,
      headers: { authorization: `Bearer ${kitchen.token}` },
      payload: { status: 'preparing' },
    });
    expect(kitchenPrep.statusCode).toBe(200);
    expect(kitchenPrep.json<{ order: OrderDto }>().order.status).toBe('preparing');

    // Kitchen CANNOT move preparing -> delivered (403)
    const kitchenDeliver = await app.inject({
      method: 'PATCH',
      url: `/api/staff/orders/${orderId}/status`,
      headers: { authorization: `Bearer ${kitchen.token}` },
      payload: { status: 'delivered' },
    });
    expect(kitchenDeliver.statusCode).toBe(403);

    // Kitchen CANNOT release table or toggle menu availability
    const kitchenRelease = await app.inject({
      method: 'POST',
      url: '/api/staff/tables/P3/release',
      headers: { authorization: `Bearer ${kitchen.token}` },
    });
    expect(kitchenRelease.statusCode).toBe(403);

    const kitchenMenu = await app.inject({
      method: 'PATCH',
      url: '/api/staff/menu/items/item-burger/availability',
      headers: { authorization: `Bearer ${kitchen.token}` },
      payload: { isAvailable: false },
    });
    expect(kitchenMenu.statusCode).toBe(403);

    // Waiter CAN move preparing -> delivered, CANNOT toggle menu availability
    const waiterDeliver = await app.inject({
      method: 'PATCH',
      url: `/api/staff/orders/${orderId}/status`,
      headers: { authorization: `Bearer ${waiter.token}` },
      payload: { status: 'delivered' },
    });
    expect(waiterDeliver.statusCode).toBe(200);
    expect(waiterDeliver.json<{ order: OrderDto }>().order.status).toBe('delivered');

    const waiterMenu = await app.inject({
      method: 'PATCH',
      url: '/api/staff/menu/items/item-burger/availability',
      headers: { authorization: `Bearer ${waiter.token}` },
      payload: { isAvailable: false },
    });
    expect(waiterMenu.statusCode).toBe(403);

    // Dashboard shows occupied table and delivered order
    const dash = await app.inject({
      method: 'GET',
      url: '/api/staff/dashboard',
      headers: { authorization: `Bearer ${admin.token}` },
    });
    expect(dash.statusCode).toBe(200);
    const dashBody = dash.json<StaffDashboardResponse>();
    const p3 = dashBody.tables.find((t) => t.id === 'P3');
    expect(p3?.activeSession?.orderCount).toBe(1);
    expect(p3?.activeSession?.totalKurus).toBe(48000);

    // Waiter releases P3
    const waiterRelease = await app.inject({
      method: 'POST',
      url: '/api/staff/tables/P3/release',
      headers: { authorization: `Bearer ${waiter.token}` },
    });
    expect(waiterRelease.statusCode).toBe(200);

    // Old customer sessionToken is now invalidated (410 SESSION_CLOSED)
    const oldSessionGet = await app.inject({
      method: 'GET',
      url: '/api/sessions/current',
      headers: { 'x-session-token': sessionToken },
    });
    expect(oldSessionGet.statusCode).toBe(410);
    expect(oldSessionGet.json().error.code).toBe(ERROR_CODES.SESSION_CLOSED);

    const oldSessionOrder = await app.inject({
      method: 'POST',
      url: '/api/sessions/current/orders',
      headers: { 'x-session-token': sessionToken },
      payload: { items: [{ menuItemId: 'item-burger', quantity: 1 }] },
    });
    expect(oldSessionOrder.statusCode).toBe(410);
    expect(oldSessionOrder.json().error.code).toBe(ERROR_CODES.SESSION_CLOSED);

    // New customer can now claim P3
    const newClaim = await app.inject({ method: 'POST', url: '/api/tables/P3/claim' });
    expect(newClaim.statusCode).toBe(201);
    const newState = await app.inject({
      method: 'GET',
      url: '/api/sessions/current',
      headers: { 'x-session-token': newClaim.json<ClaimTableResponse>().sessionToken },
    });
    expect(newState.json<{ session: CustomerSessionState }>().session.orders).toHaveLength(0);
  });

  it('broadcasts WebSocket events with strict session and staff privacy isolation', async () => {
    const app = await createTestApp();
    const address = await app.listen({ port: 0, host: '127.0.0.1' });
    const wsUrl = address.replace(/^http/, 'ws') + '/ws';

    const admin = await loginStaff(app, 'yonetici', 'ayayogi2026');

    const publicClient = await createWsClient(wsUrl);
    const staffClient = await createWsClient(wsUrl);
    wsClients.push(publicClient, staffClient);

    sendWs(publicClient, { type: 'subscribe:public' });
    sendWs(staffClient, { type: 'subscribe:staff', token: admin.token });

    await publicClient.waitForEvent((e) => e.type === 'subscribed' && e.channel === 'public');
    await staffClient.waitForEvent((e) => e.type === 'subscribed' && e.channel === 'staff');

    // Claim P1 & P2
    const claimP1 = (
      await app.inject({ method: 'POST', url: '/api/tables/P1/claim' })
    ).json<ClaimTableResponse>();
    const claimP2 = (
      await app.inject({ method: 'POST', url: '/api/tables/P2/claim' })
    ).json<ClaimTableResponse>();

    await publicClient.waitForEvent((e) => e.type === 'tables:updated');
    await staffClient.waitForEvent((e) => e.type === 'tables:updated');

    const p2Client = await createWsClient(wsUrl);
    wsClients.push(p2Client);
    sendWs(p2Client, { type: 'subscribe:session', sessionToken: claimP2.sessionToken });
    await p2Client.waitForEvent((e) => e.type === 'subscribed' && e.channel === 'session');

    // Order placed on P1
    const orderRes = await app.inject({
      method: 'POST',
      url: '/api/sessions/current/orders',
      headers: { 'x-session-token': claimP1.sessionToken },
      payload: { items: [{ menuItemId: 'item-limonata', quantity: 1 }] },
    });
    const orderId = orderRes.json<{ order: OrderDto }>().order.id;

    // Staff updates P1 order status
    await app.inject({
      method: 'PATCH',
      url: `/api/staff/orders/${orderId}/status`,
      headers: { authorization: `Bearer ${admin.token}` },
      payload: { status: 'preparing' },
    });

    await staffClient.waitForEvent((e) => e.type === 'order:created' && e.order.id === orderId);
    await staffClient.waitForEvent((e) => e.type === 'order:updated' && e.order.id === orderId);

    // Wait briefly to confirm publicClient and p2Client did NOT receive P1's order events
    await new Promise((r) => setTimeout(r, 100));
    expect(publicClient.events.some((e) => e.type === 'order:created')).toBe(false);
    expect(p2Client.events.some((e) => e.type === 'order:created')).toBe(false);

    // Staff releases P2 -> p2Client receives session:closed
    await app.inject({
      method: 'POST',
      url: '/api/staff/tables/P2/release',
      headers: { authorization: `Bearer ${admin.token}` },
    });

    const closedEvent = await p2Client.waitForEvent(
      (e) => e.type === 'session:closed' && e.tableId === 'P2',
    );
    expect(closedEvent.type).toBe('session:closed');
  });
});
