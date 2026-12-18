import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { requireSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';
import { STORAGE_BUCKETS } from '../../constants/index.js';

const router = Router();

// Public: get restricted preview configuration for a book (never exposes full digital PDF)
router.get(
  '/preview/:bookId',
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data: preview, error } = await supabase
      .from('book_previews')
      .select('id, book_id, preview_pdf_url, sample_start_page, sample_end_page, total_sample_pages, is_enabled')
      .eq('book_id', req.params.bookId)
      .eq('is_enabled', true)
      .maybeSingle();

    if (error) throw new AppError(error.message, 500, 'PREVIEW_FETCH_FAILED');
    if (!preview) throw new AppError('Preview is not available for this book.', 404, 'PREVIEW_NOT_FOUND');

    return sendSuccess(res, preview);
  })
);

// Customer: list purchased digital books
router.get(
  '/library',
  authenticate,
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data, error } = await supabase
      .from('digital_purchases')
      .select(`
        id, granted_at, last_accessed_at, order_id,
        book:books(id, title, slug, author, cover_url, pages_count, language)
      `)
      .eq('user_id', req.user.id)
      .order('granted_at', { ascending: false });

    if (error) throw new AppError(error.message, 500, 'LIBRARY_FETCH_FAILED');
    return sendSuccess(res, data || []);
  })
);

// Customer: generate short-lived signed URL for a purchased digital book
router.get(
  '/read/:bookId',
  authenticate,
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();

    const { data: purchase } = await supabase
      .from('digital_purchases')
      .select('id')
      .eq('user_id', req.user.id)
      .eq('book_id', req.params.bookId)
      .maybeSingle();

    if (!purchase && req.user.role !== 'admin') {
      throw new AppError('You have not purchased the digital edition of this book.', 403, 'DIGITAL_ACCESS_DENIED');
    }

    const { data: book } = await supabase
      .from('books')
      .select('id, title, author, digital_file_path')
      .eq('id', req.params.bookId)
      .maybeSingle();

    if (!book || !book.digital_file_path) {
      throw new AppError('Digital book file is not uploaded yet.', 404, 'DIGITAL_FILE_NOT_FOUND');
    }

    const { data: signed, error: signError } = await supabase.storage
      .from(STORAGE_BUCKETS.DIGITAL_BOOKS)
      .createSignedUrl(book.digital_file_path, 60 * 15); // 15-minute expiry

    if (signError || !signed?.signedUrl) {
      throw new AppError('Could not generate secure reading link.', 500, 'SIGNED_URL_FAILED');
    }

    if (purchase) {
      await supabase
        .from('digital_purchases')
        .update({ last_accessed_at: new Date().toISOString() })
        .eq('id', purchase.id);
    }

    return sendSuccess(res, {
      bookId: book.id,
      title: book.title,
      author: book.author,
      signedUrl: signed.signedUrl,
      expiresInSeconds: 900,
    });
  })
);

// Admin: list all digital-enabled books & purchase counts
router.get(
  '/admin/all',
  authenticate,
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data, error } = await supabase
      .from('books')
      .select('id, title, author, format, digital_price, digital_file_path, is_published, book_previews(*)')
      .in('format', ['digital', 'both'])
      .order('created_at', { ascending: false });

    if (error) throw new AppError(error.message, 500, 'DIGITAL_BOOKS_FETCH_FAILED');
    return sendSuccess(res, data || []);
  })
);

export default router;
