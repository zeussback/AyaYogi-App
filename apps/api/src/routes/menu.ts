import type { FastifyInstance } from 'fastify';
import type { MenuRepository } from '../repositories/menuRepo.js';

export function registerMenuRoutes(
  app: FastifyInstance,
  menuRepo: MenuRepository,
): void {
  app.get('/api/menu', async () => {
    return { categories: menuRepo.listCategoriesWithItems() };
  });
}
