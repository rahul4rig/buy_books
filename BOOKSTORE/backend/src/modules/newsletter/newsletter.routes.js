import { z } from 'zod';
import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { requireSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';

const subscribeSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
});

const router = Router();

router.post(
  '/subscribe',
  validate({ body: subscribeSchema }),
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    const email = req.body.email.trim().toLowerCase();

    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .upsert({ email, is_active: true }, { onConflict: 'email' })
      .select('id, email, subscribed_at')
      .single();

    if (error) throw new AppError(error.message, 400, 'NEWSLETTER_SUBSCRIBE_FAILED');
    return sendSuccess(res, data, 'Subscribed to newsletter.', 201);
  })
);

export default router;
