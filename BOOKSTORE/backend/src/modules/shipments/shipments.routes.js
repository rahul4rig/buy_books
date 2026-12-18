import { z } from 'zod';
import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { requireSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';

const updateShipmentSchema = z.object({
  carrier: z.string().max(100).optional().nullable(),
  tracking_number: z.string().max(120).optional().nullable(),
  tracking_url: z.string().url().optional().nullable(),
  status: z
    .enum(['pending', 'packed', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled'])
    .optional(),
  estimated_delivery: z.string().optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

const router = Router();
router.use(authenticate);

router.get(
  '/order/:orderId',
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data: order } = await supabase
      .from('orders')
      .select('id, user_id')
      .eq('id', req.params.orderId)
      .maybeSingle();

    if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    if (order.user_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('Forbidden.', 403, 'FORBIDDEN');
    }

    const { data: shipment, error } = await supabase
      .from('shipments')
      .select('*')
      .eq('order_id', req.params.orderId)
      .maybeSingle();

    if (error) throw new AppError(error.message, 500, 'SHIPMENT_FETCH_FAILED');
    return sendSuccess(res, shipment);
  })
);

router.patch(
  '/order/:orderId',
  requireAdmin,
  validate({ body: updateShipmentSchema }),
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    const payload = { ...req.body };
    if (payload.status === 'shipped' && !payload.shipped_at) {
      payload.shipped_at = new Date().toISOString();
    }
    if (payload.status === 'delivered' && !payload.delivered_at) {
      payload.delivered_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from('shipments')
      .upsert({ order_id: req.params.orderId, ...payload }, { onConflict: 'order_id' })
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 400, 'SHIPMENT_UPDATE_FAILED');

    // Sync order status for major shipment milestones
    if (payload.status === 'shipped') {
      await supabase.from('orders').update({ status: 'shipped' }).eq('id', req.params.orderId);
    } else if (payload.status === 'delivered') {
      await supabase.from('orders').update({ status: 'delivered' }).eq('id', req.params.orderId);
    }

    return sendSuccess(res, data, 'Shipment updated.');
  })
);

export default router;
