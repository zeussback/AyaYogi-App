import { timingSafeEqual } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import {
  ERROR_CODES,
  joinTableSchema,
  type ClaimTableResponse,
  type JoinTableResponse,
} from '@ayayogi/shared';
import { AppError } from '../errors.js';
import type { JoinCodeRateLimiter } from '../middleware/rateLimit.js';
import type { WsHub } from '../realtime/wsHub.js';
import type { SessionRepository } from '../repositories/sessionRepo.js';
import type { TableRepository } from '../repositories/tableRepo.js';

interface TableRouteDeps {
  tableRepo: TableRepository;
  sessionRepo: SessionRepository;
  joinRateLimiter: JoinCodeRateLimiter;
  wsHub: WsHub;
}

export function registerTableRoutes(app: FastifyInstance, deps: TableRouteDeps): void {
  const { tableRepo, sessionRepo, joinRateLimiter, wsHub } = deps;

  app.get('/api/tables', async () => {
    return { tables: tableRepo.listPublicTables() };
  });

  app.post<{ Params: { tableId: string } }>(
    '/api/tables/:tableId/claim',
    async (req, reply) => {
      const { tableId } = req.params;
      const claimed = tableRepo.claimTableAtomic(tableId);
      const sessionState = sessionRepo.getCustomerSessionState(claimed.sessionId);

      wsHub.broadcastTablesUpdated(tableRepo.listPublicTables());

      const response: ClaimTableResponse = {
        sessionToken: claimed.sessionToken,
        session: sessionState,
      };
      return reply.status(201).send(response);
    },
  );

  app.post<{ Params: { tableId: string } }>(
    '/api/tables/:tableId/join',
    async (req) => {
      const { tableId } = req.params;
      const rateKey = `${req.ip}:${tableId}`;

      joinRateLimiter.assertAllowed(rateKey);

      const body = joinTableSchema.parse(req.body);
      const table = tableRepo.findTableById(tableId);
      if (!table) {
        throw new AppError(404, ERROR_CODES.TABLE_NOT_FOUND, 'Masa bulunamadı.');
      }

      const activeSession = sessionRepo.findActiveSessionByTableId(tableId);
      if (!activeSession) {
        throw new AppError(
          409,
          ERROR_CODES.TABLE_NOT_OCCUPIED,
          'Bu masa şu anda müsait; doğrudan seçebilirsiniz.',
        );
      }

      const expectedBuf = Buffer.from(activeSession.joinCode, 'utf8');
      const actualBuf = Buffer.from(body.joinCode, 'utf8');
      const matches =
        expectedBuf.length === actualBuf.length && timingSafeEqual(expectedBuf, actualBuf);

      if (!matches) {
        joinRateLimiter.recordFailure(rateKey);
        throw new AppError(
          401,
          ERROR_CODES.INVALID_JOIN_CODE,
          'Masa kodu hatalı. Lütfen masadaki kodla tekrar deneyin.',
        );
      }

      joinRateLimiter.reset(rateKey);
      const response: JoinTableResponse = {
        sessionToken: activeSession.sessionToken,
        session: sessionRepo.getCustomerSessionState(activeSession.id),
      };
      return response;
    },
  );
}
