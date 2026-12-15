import type { FastifyInstance } from 'fastify';
import { createOrderSchema } from '@ayayogi/shared';
import { createSessionAuthHook } from '../middleware/sessionAuth.js';
import type { WsHub } from '../realtime/wsHub.js';
import type { OrderRepository } from '../repositories/orderRepo.js';
import type { SessionRepository } from '../repositories/sessionRepo.js';
import type { TableRepository } from '../repositories/tableRepo.js';

interface SessionRouteDeps {
  sessionRepo: SessionRepository;
  tableRepo: TableRepository;
  orderRepo: OrderRepository;
  wsHub: WsHub;
}

export function registerSessionRoutes(
  app: FastifyInstance,
  deps: SessionRouteDeps,
): void {
  const { sessionRepo, tableRepo, orderRepo, wsHub } = deps;
  const verifySession = createSessionAuthHook(sessionRepo);

  app.get(
    '/api/sessions/current',
    { preHandler: verifySession },
    async (req) => {
      return {
        session: sessionRepo.getCustomerSessionState(req.tableSession!.id),
      };
    },
  );

  app.post(
    '/api/sessions/current/leave',
    { preHandler: verifySession },
    async (req) => {
      const closed = sessionRepo.leaveSessionAtomic(req.tableSession!.id);

      wsHub.broadcastSessionClosed(closed.sessionId, closed.tableId, 'customer_left');
      wsHub.broadcastTablesUpdated(tableRepo.listPublicTables());

      return { ok: true, tableId: closed.tableId };
    },
  );

  app.post(
    '/api/sessions/current/orders',
    { preHandler: verifySession },
    async (req, reply) => {
      const input = createOrderSchema.parse(req.body);
      const order = orderRepo.createOrderAtomic(req.tableSession!.id, input);

      wsHub.broadcastOrderCreated(order);

      return reply.status(201).send({ order });
    },
  );
}
