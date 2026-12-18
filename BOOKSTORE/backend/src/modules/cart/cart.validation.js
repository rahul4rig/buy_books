import { z } from 'zod';

export const addCartItemSchema = z.object({
  book_id: z.string().uuid(),
  format: z.enum(['physical', 'digital']).default('physical'),
  quantity: z.coerce.number().int().min(1).max(50).default(1),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(50),
});
