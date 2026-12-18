import { z } from 'zod';
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { requireSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';

const wishlistBodySchema = z.object({ book_id: z.string().uuid() });

const wishlistService = {
  async list(userId) {
    const supabase = requireSupabaseAdmin();
    const { data, error } = await supabase
      .from('wishlists')
      .select('id, created_at, book:books(id, title, slug, author, cover_url, price, discount_percent, digital_price, format, average_rating, ratings_count, inventory(stock_quantity))')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw new AppError(error.message, 500, 'WISHLIST_FETCH_FAILED');
    return data || [];
  },
  async add(userId, bookId) {
    const supabase = requireSupabaseAdmin();
    const { error } = await supabase
      .from('wishlists')
      .upsert({ user_id: userId, book_id: bookId }, { onConflict: 'user_id,book_id' });
    if (error) throw new AppError(error.message, 400, 'WISHLIST_ADD_FAILED');
    return this.list(userId);
  },
  async remove(userId, bookId) {
    const supabase = requireSupabaseAdmin();
    const { error } = await supabase
      .from('wishlists')
      .delete()
      .eq('user_id', userId)
      .eq('book_id', bookId);
    if (error) throw new AppError(error.message, 400, 'WISHLIST_REMOVE_FAILED');
    return this.list(userId);
  },
};

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => sendSuccess(res, await wishlistService.list(req.user.id)))
);
router.post(
  '/',
  validate({ body: wishlistBodySchema }),
  asyncHandler(async (req, res) =>
    sendSuccess(res, await wishlistService.add(req.user.id, req.body.book_id), 'Added to wishlist.', 201)
  )
);
router.delete(
  '/:bookId',
  asyncHandler(async (req, res) =>
    sendSuccess(res, await wishlistService.remove(req.user.id, req.params.bookId), 'Removed from wishlist.')
  )
);

export default router;
