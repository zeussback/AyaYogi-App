import type { FastifyRequest } from 'fastify';
import { ERROR_CODES } from '@ayayogi/shared';
import { AppError } from '../errors.js';
import type { SessionRepository } from '../repositories/sessionRepo.js';

export function createSessionAuthHook(sessionRepo: SessionRepository) {
  return async function verifyTableSession(req: FastifyRequest): Promise<void> {
    const rawHeader = req.headers['x-session-token'];
    const token = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;

    if (!token || token.trim().length === 0) {
      throw new AppError(
        401,
        ERROR_CODES.SESSION_REQUIRED,
        'Masa oturum anahtarı gereklidir.',
      );
    }

    const session = sessionRepo.findSessionByToken(token.trim());
    if (!session) {
      throw new AppError(
        401,
        ERROR_CODES.SESSION_INVALID,
        'Geçersiz masa oturumu.',
      );
    }

    if (session.status !== 'active') {
      throw new AppError(
        410,
        ERROR_CODES.SESSION_CLOSED,
        'Bu masa oturumu kapatılmıştır.',
      );
    }

    req.tableSession = session;
  };
}
