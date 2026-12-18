import { z } from 'zod';
import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { requireSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';

const reviewBodySchema = z.object({
  book_id: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().max(120).optional().nullable(),
  comment: z.string().min(3).max(2000),
});

const updateReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5).optional(),
  title: z.string().max(120).optional().nullable(),
  comment: z.string().min(3).max(2000).optional(),
});

const moderateReviewSchema = z.object({
  is_approved: z.boolean(),
});

async function recalculateBookRating(bookId) {
  const supabase = requireSupabaseAdmin();
  const { data: approved } = await supabase
    .from('reviews')
    .select('rating')
    .eq('book_id', bookId)
    .eq('is_approved', true);

  const count = approved?.length || 0;
  const avg =
    count > 0 ? Math.round((approved.reduce((acc, r) => acc + r.rating, 0) / count) * 100) / 100 : 0;

  await supabase.from('books').update({ average_rating: avg, ratings_count: count }).eq('id', bookId);
}

const router = Router();

router.get(
  '/highlights',
  asyncHandler(async (_req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data, error } = await supabase
      .from('reviews')
      .select('id, rating, title, comment, created_at, author:profiles(full_name), book:books(title, slug)')
      .eq('is_approved', true)
      .gte('rating', 4)
      .order('created_at', { ascending: false })
      .limit(6);

    if (error) throw new AppError(error.message, 500, 'REVIEW_HIGHLIGHTS_FAILED');
    return sendSuccess(res, data || []);
  })
);

router.get(
  '/book/:bookId',
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data, error } = await supabase
      .from('reviews')
      .select('*, author:profiles(id, full_name, avatar_url)')
      .eq('book_id', req.params.bookId)
      .eq('is_approved', true)
      .order('created_at', { ascending: false });

    if (error) throw new AppError(error.message, 500, 'REVIEWS_FETCH_FAILED');
    return sendSuccess(res, data || []);
  })
);

router.get(
  '/admin/all',
  authenticate,
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data, error } = await supabase
      .from('reviews')
      .select('*, book:books(id, title), author:profiles(id, full_name, email)')
      .order('created_at', { ascending: false });

    if (error) throw new AppError(error.message, 500, 'ADMIN_REVIEWS_FETCH_FAILED');
    return sendSuccess(res, data || []);
  })
);

router.post(
  '/',
  authenticate,
  validate({ body: reviewBodySchema }),
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data, error } = await supabase
      .from('reviews')
      .upsert(
        {
          book_id: req.body.book_id,
          user_id: req.user.id,
          rating: req.body.rating,
          title: req.body.title || null,
          comment: req.body.comment,
          is_approved: true,
        },
        { onConflict: 'book_id,user_id' }
      )
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 400, 'REVIEW_SAVE_FAILED');
    await recalculateBookRating(req.body.book_id);
    return sendSuccess(res, data, 'Review submitted.', 201);
  })
);

router.patch(
  '/:id',
  authenticate,
  validate({ body: updateReviewSchema }),
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data: existing } = await supabase.from('reviews').select('*').eq('id', req.params.id).maybeSingle();
    if (!existing) throw new AppError('Review not found.', 404, 'REVIEW_NOT_FOUND');
    if (existing.user_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('Forbidden.', 403, 'FORBIDDEN');
    }

    const { data, error } = await supabase
      .from('reviews')
      .update(req.body)
      .eq('id', req.params.id)
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 400, 'REVIEW_UPDATE_FAILED');
    await recalculateBookRating(existing.book_id);
    return sendSuccess(res, data, 'Review updated.');
  })
);

router.patch(
  '/:id/moderate',
  authenticate,
  requireAdmin,
  validate({ body: moderateReviewSchema }),
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data, error } = await supabase
      .from('reviews')
      .update({ is_approved: req.body.is_approved })
      .eq('id', req.params.id)
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 400, 'REVIEW_MODERATE_FAILED');
    await recalculateBookRating(data.book_id);
    return sendSuccess(res, data, 'Review moderation updated.');
  })
);

router.delete(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data: existing } = await supabase.from('reviews').select('*').eq('id', req.params.id).maybeSingle();
    if (!existing) throw new AppError('Review not found.', 404, 'REVIEW_NOT_FOUND');
    if (existing.user_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('Forbidden.', 403, 'FORBIDDEN');
    }

    const { error } = await supabase.from('reviews').delete().eq('id', req.params.id);
    if (error) throw new AppError(error.message, 400, 'REVIEW_DELETE_FAILED');
    await recalculateBookRating(existing.book_id);
    return sendSuccess(res, { deleted: true }, 'Review deleted.');
  })
);

export default router;
