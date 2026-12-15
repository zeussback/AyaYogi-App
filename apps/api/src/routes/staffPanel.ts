import type { FastifyInstance } from 'fastify';
import {
  updateMenuAvailabilitySchema,
  updateOrderStatusSchema,
  type StaffDashboardResponse,
} from '@ayayogi/shared';
import { createStaffAuthHook, requireRoles } from '../middleware/staffAuth.js';
import type { WsHub } from '../realtime/wsHub.js';
import type { MenuRepository } from '../repositories/menuRepo.js';
import type { OrderRepository } from '../repositories/orderRepo.js';
import type { StaffRepository } from '../repositories/staffRepo.js';
import type { TableRepository } from '../repositories/tableRepo.js';

interface StaffPanelRouteDeps {
  staffRepo: StaffRepository;
  tableRepo: TableRepository;
  orderRepo: OrderRepository;
  menuRepo: MenuRepository;
  wsHub: WsHub;
}

export function registerStaffPanelRoutes(
  app: FastifyInstance,
  deps: StaffPanelRouteDeps,
): void {
  const { staffRepo, tableRepo, orderRepo, menuRepo, wsHub } = deps;
  const verifyStaff = createStaffAuthHook(staffRepo);

  app.get(
    '/api/staff/dashboard',
    { preHandler: verifyStaff },
    async () => {
      const response: StaffDashboardResponse = {
        tables: tableRepo.listStaffTables(),
        orders: orderRepo.listActiveOrders(),
      };
      return response;
    },
  );

  app.patch<{ Params: { orderId: string } }>(
    '/api/staff/orders/:orderId/status',
    { preHandler: verifyStaff },
    async (req) => {
      const body = updateOrderStatusSchema.parse(req.body);
      const order = orderRepo.updateOrderStatusAtomic(
        req.params.orderId,
        req.staffUser!.role,
        body.status,
      );

      wsHub.broadcastOrderUpdated(order);

      return { order };
    },
  );

  app.post<{ Params: { tableId: string } }>(
    '/api/staff/tables/:tableId/release',
    { preHandler: [verifyStaff, requireRoles('admin', 'waiter')] },
    async (req) => {
      const released = tableRepo.releaseTableAtomic(
        req.params.tableId,
        req.staffUser!.id,
      );

      wsHub.broadcastSessionClosed(
        released.closedSessionId,
        released.tableId,
        'staff_released',
      );
      wsHub.broadcastTablesUpdated(tableRepo.listPublicTables());

      return { ok: true, tableId: released.tableId };
    },
  );

  app.patch<{ Params: { itemId: string } }>(
    '/api/staff/menu/items/:itemId/availability',
    { preHandler: [verifyStaff, requireRoles('admin')] },
    async (req) => {
      const body = updateMenuAvailabilitySchema.parse(req.body);
      const item = menuRepo.setItemAvailability(req.params.itemId, body.isAvailable);

      wsHub.broadcastMenuUpdated(item);

      return { item };
    },
  );
}
