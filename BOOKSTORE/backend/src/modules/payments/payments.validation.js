import { z } from 'zod';

export const createPaymentOrderSchema = z.object({
  order_id: z.string().uuid(),
});

export const verifyPaymentSchema = z.object({
  order_id: z.string().uuid(),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export const refundPaymentSchema = z.object({
  amount: z.coerce.number().positive().optional(),
  notes: z.string().max(300).optional(),
});
