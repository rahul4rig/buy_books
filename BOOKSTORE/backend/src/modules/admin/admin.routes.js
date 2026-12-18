import { z } from 'zod';
import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { requireSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';

const settingsSchema = z.object({
  store_name: z.string().min(2).max(120).optional(),
  support_email: z.string().email().optional(),
  currency: z.string().min(3).max(10).optional(),
  shipping_flat_rate: z.coerce.number().min(0).optional(),
  free_shipping_threshold: z.coerce.number().min(0).optional(),
  tax_percent: z.coerce.number().min(0).max(50).optional(),
});

const router = Router();

router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data, error } = await supabase.from('store_settings').select('*').eq('id', 1).maybeSingle();
    if (error) throw new AppError(error.message, 500, 'SETTINGS_FETCH_FAILED');
    return sendSuccess(res, data);
  })
);

router.patch(
  '/settings',
  authenticate,
  requireAdmin,
  validate({ body: settingsSchema }),
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data, error } = await supabase
      .from('store_settings')
      .upsert({ id: 1, ...req.body }, { onConflict: 'id' })
      .select('*')
      .single();
    if (error) throw new AppError(error.message, 400, 'SETTINGS_UPDATE_FAILED');
    return sendSuccess(res, data, 'Store settings updated.');
  })
);

export default router;
