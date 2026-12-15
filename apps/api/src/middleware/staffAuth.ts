import type { FastifyRequest } from 'fastify';
import { ERROR_CODES, type StaffRole } from '@ayayogi/shared';
import { AppError } from '../errors.js';
import type { StaffRepository } from '../repositories/staffRepo.js';

export function createStaffAuthHook(staffRepo: StaffRepository) {
  return async function verifyStaffJwt(req: FastifyRequest): Promise<void> {
    try {
      await req.jwtVerify();
    } catch {
      throw new AppError(
        401,
        ERROR_CODES.UNAUTHORIZED,
        'Personel oturumu geçersiz veya süresi dolmuş.',
      );
    }

    const staff = staffRepo.findActiveById(req.user.sub);
    if (!staff) {
      throw new AppError(
        401,
        ERROR_CODES.UNAUTHORIZED,
        'Personel hesabı bulunamadı veya pasif.',
      );
    }

    req.staffUser = staff;
  };
}

export function requireRoles(...roles: StaffRole[]) {
  return async function checkRole(req: FastifyRequest): Promise<void> {
    if (!req.staffUser) {
      throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Giriş gereklidir.');
    }
    if (!roles.includes(req.staffUser.role)) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Bu işlem için yetkiniz bulunmuyor.',
      );
    }
  };
}
