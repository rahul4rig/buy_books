import { z } from 'zod';

export const updateInventorySchema = z.object({
  stock_quantity: z.coerce.number().int().min(0),
  low_stock_threshold: z.coerce.number().int().min(0).optional(),
  sku: z.string().max(80).optional().nullable(),
});
