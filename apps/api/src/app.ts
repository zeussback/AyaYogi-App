import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import websocket from '@fastify/websocket';
import Fastify, { type FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { ERROR_CODES, type StaffRole } from '@ayayogi/shared';
import { loadConfig, type AppConfig } from './config.js';
import { openDatabase } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { AppError, toApiErrorResponse } from './errors.js';
import { JoinCodeRateLimiter } from './middleware/rateLimit.js';
import { WsHub } from './realtime/wsHub.js';
import { MenuRepository } from './repositories/menuRepo.js';
import { OrderRepository } from './repositories/orderRepo.js';
import { SessionRepository } from './repositories/sessionRepo.js';
import { StaffRepository } from './repositories/staffRepo.js';
import { TableRepository } from './repositories/tableRepo.js';
import { registerMenuRoutes } from './routes/menu.js';
import { registerSessionRoutes } from './routes/sessions.js';
import { registerStaffAuthRoutes } from './routes/staffAuth.js';
import { registerStaffPanelRoutes } from './routes/staffPanel.js';
import { registerTableRoutes } from './routes/tables.js';
import { registerWsRoute } from './routes/ws.js';

export async function buildApp(
  overrides: Partial<AppConfig> = {},
): Promise<FastifyInstance> {
  const config = loadConfig(overrides);
  const db = openDatabase(config.dbPath);

  if (config.seed) {
    seedDatabase(db);
  }

  const app = Fastify({ logger: false });

  await app.register(cors, {
    origin:
      config.corsOrigin === '*'
        ? true
        : config.corsOrigin.split(',').map((s) => s.trim()),
  });

  await app.register(jwt, {
    secret: config.jwtSecret,
  });

  await app.register(websocket);

  const tableRepo = new TableRepository(db);
  const orderRepo = new OrderRepository(db);
  const sessionRepo = new SessionRepository(db, orderRepo);
  const menuRepo = new MenuRepository(db);
  const staffRepo = new StaffRepository(db);

  const joinRateLimiter = new JoinCodeRateLimiter(
    config.joinRateLimitMax,
    config.joinRateLimitWindowMs,
  );

  const wsHub = new WsHub(sessionRepo, staffRepo, (token) => {
    return app.jwt.verify<{ sub: string; role: StaffRole }>(token);
  });

  app.setErrorHandler((error, _req, reply) => {
    if (error instanceof AppError) {
      return reply
        .status(error.statusCode)
        .send(toApiErrorResponse(error.code, error.message, error.details));
    }

    if (error instanceof ZodError) {
      return reply
        .status(400)
        .send(
          toApiErrorResponse(
            ERROR_CODES.VALIDATION_ERROR,
            'Geçersiz istek verisi.',
            error.flatten(),
          ),
        );
    }

    return reply
      .status(500)
      .send(
        toApiErrorResponse(
          ERROR_CODES.INTERNAL_ERROR,
          'Beklenmeyen bir sunucu hatası oluştu.',
        ),
      );
  });

  app.get('/api/health', async () => {
    return { ok: true, service: 'ayayogi-api' };
  });

  registerTableRoutes(app, { tableRepo, sessionRepo, joinRateLimiter, wsHub });
  registerMenuRoutes(app, menuRepo);
  registerSessionRoutes(app, { sessionRepo, tableRepo, orderRepo, wsHub });
  registerStaffAuthRoutes(app, staffRepo);
  registerStaffPanelRoutes(app, {
    staffRepo,
    tableRepo,
    orderRepo,
    menuRepo,
    wsHub,
  });
  registerWsRoute(app, wsHub);

  app.addHook('onClose', async () => {
    wsHub.closeAll();
    db.close();
  });

  return app;
}
