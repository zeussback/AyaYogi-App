import type { FastifyInstance } from 'fastify';
import {
  ERROR_CODES,
  staffLoginSchema,
  type StaffLoginResponse,
  type StaffUserDto,
} from '@ayayogi/shared';
import { verifyPassword } from '../db/password.js';
import { AppError } from '../errors.js';
import { createStaffAuthHook } from '../middleware/staffAuth.js';
import type { StaffRepository } from '../repositories/staffRepo.js';

export function registerStaffAuthRoutes(
  app: FastifyInstance,
  staffRepo: StaffRepository,
): void {
  const verifyStaff = createStaffAuthHook(staffRepo);

  app.post('/api/staff/auth/login', async (req) => {
    const body = staffLoginSchema.parse(req.body);
    const staff = staffRepo.findByUsername(body.username);

    if (!staff || !staff.isActive || !verifyPassword(body.password, staff.passwordHash)) {
      throw new AppError(
        401,
        ERROR_CODES.UNAUTHORIZED,
        'Kullanıcı adı veya şifre hatalı.',
      );
    }

    const user: StaffUserDto = {
      id: staff.id,
      username: staff.username,
      displayName: staff.displayName,
      role: staff.role,
    };

    const token = await app.jwt.sign(
      { sub: staff.id, role: staff.role },
      { expiresIn: '12h' },
    );

    const response: StaffLoginResponse = { token, user };
    return response;
  });

  app.get(
    '/api/staff/auth/me',
    { preHandler: verifyStaff },
    async (req) => {
      return { user: req.staffUser! };
    },
  );
}
