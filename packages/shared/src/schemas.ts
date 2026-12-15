import { z } from 'zod';
import {
  ORDER_STATUSES,
  STAFF_ROLES,
  TABLE_STATUSES,
  TABLE_ZONES,
} from './constants.js';

export const tableZoneSchema = z.enum(TABLE_ZONES);
export const tableStatusSchema = z.enum(TABLE_STATUSES);
export const orderStatusSchema = z.enum(ORDER_STATUSES);
export const staffRoleSchema = z.enum(STAFF_ROLES);

export const joinTableSchema = z.object({
  joinCode: z.string().regex(/^\d{4}$/, 'Masa kodu 4 haneli rakam olmalıdır'),
});
export type JoinTableInput = z.infer<typeof joinTableSchema>;

export const createOrderItemSchema = z.object({
  menuItemId: z.string().min(1),
  quantity: z.number().int().min(1).max(50),
});
export type CreateOrderItemInput = z.infer<typeof createOrderItemSchema>;

export const createOrderSchema = z.object({
  items: z
    .array(createOrderItemSchema)
    .min(1, 'En az bir ürün seçmelisiniz')
    .max(50),
  note: z.string().trim().max(300).optional().default(''),
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const updateOrderStatusSchema = z.object({
  status: z.enum(['preparing', 'delivered']),
});
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export const updateMenuAvailabilitySchema = z.object({
  isAvailable: z.boolean(),
});
export type UpdateMenuAvailabilityInput = z.infer<typeof updateMenuAvailabilitySchema>;

export const staffLoginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});
export type StaffLoginInput = z.infer<typeof staffLoginSchema>;

export const wsClientMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('subscribe:public') }),
  z.object({
    type: z.literal('subscribe:session'),
    sessionToken: z.string().min(1),
  }),
  z.object({
    type: z.literal('subscribe:staff'),
    token: z.string().min(1),
  }),
  z.object({ type: z.literal('ping') }),
]);
export type WsClientMessage = z.infer<typeof wsClientMessageSchema>;
