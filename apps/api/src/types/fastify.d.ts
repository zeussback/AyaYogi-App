import '@fastify/jwt';
import type { StaffRole, StaffUserDto } from '@ayayogi/shared';
import type { SessionRecord } from '../repositories/sessionRepo.js';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: {
      sub: string;
      role: StaffRole;
    };
    user: {
      sub: string;
      role: StaffRole;
    };
  }
}

declare module 'fastify' {
  interface FastifyRequest {
    tableSession?: SessionRecord;
    staffUser?: StaffUserDto;
  }
}
