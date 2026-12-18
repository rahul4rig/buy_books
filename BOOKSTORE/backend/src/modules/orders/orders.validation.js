import { z } from 'zod';

const addressSchema = z.object({
  full_name: z.string().min(2),
  phone: z.string().min(7),
  address_line1: z.string().min(4),
  address_line2: z.string().optional().nullable(),
  city: z.string().min(2),
  state: z.string().min(2),
  postal_code: z.string().min(4),
  country: z.string().default('India'),
});

export const createOrderSchema = z.object({
  address_id: z.string().uuid().optional(),
  address: addressSchema.optional(),
  coupon_code: z.string().trim().optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  direct_items: z
    .array(
      z.object({
        book_id: z.string().uuid(),
        format: z.enum(['physical', 'digital']).default('physical'),
        quantity: z.coerce.number().int().min(1).max(20).default(1),
      })
    )
    .optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded']),
});
