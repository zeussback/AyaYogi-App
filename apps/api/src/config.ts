import path from 'node:path';

export interface AppConfig {
  port: number;
  host: string;
  dbPath: string;
  jwtSecret: string;
  corsOrigin: string;
  joinRateLimitMax: number;
  joinRateLimitWindowMs: number;
  seed: boolean;
}

export function loadConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  const rawDbPath = overrides.dbPath ?? process.env.DB_PATH;
  const dbPath =
    rawDbPath === ':memory:'
      ? ':memory:'
      : rawDbPath
        ? path.resolve(rawDbPath)
        : path.resolve(process.cwd(), 'data/ayayogi.db');

  return {
    port: overrides.port ?? Number(process.env.PORT ?? 3001),
    host: overrides.host ?? process.env.HOST ?? '0.0.0.0',
    dbPath,
    jwtSecret:
      overrides.jwtSecret ??
      process.env.JWT_SECRET ??
      'ayayogi-dev-jwt-secret-change-in-production',
    corsOrigin: overrides.corsOrigin ?? process.env.CORS_ORIGIN ?? '*',
    joinRateLimitMax: overrides.joinRateLimitMax ?? 5,
    joinRateLimitWindowMs: overrides.joinRateLimitWindowMs ?? 60_000,
    seed: overrides.seed ?? true,
  };
}
