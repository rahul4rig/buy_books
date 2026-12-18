import { z } from 'zod';
import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { requireSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';

const addressSchema = z.object({
  full_name: z.string().min(2).max(120),
  phone: z.string().min(7).max(20),
  address_line1: z.string().min(4).max(250),
  address_line2: z.string().max(250).optional().nullable(),
  landmark: z.string().max(200).optional().nullable(),
  city: z.string().min(2).max(100),
  state: z.string().min(2).max(100),
  postal_code: z.string().min(4).max(20),
  country: z.string().min(2).max(80).default('India'),
  is_default: z.boolean().default(false),
});

const router = Router();
router.use(authenticate);

// Customer addresses CRUD
router.get(
  '/addresses',
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', req.user.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) throw new AppError(error.message, 500, 'ADDRESSES_FETCH_FAILED');
    return sendSuccess(res, data || []);
  })
);

router.post(
  '/addresses',
  validate({ body: addressSchema }),
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    if (req.body.is_default) {
      await supabase.from('addresses').update({ is_default: false }).eq('user_id', req.user.id);
    }
    const { data, error } = await supabase
      .from('addresses')
      .insert({ ...req.body, user_id: req.user.id })
      .select('*')
      .single();
    if (error) throw new AppError(error.message, 400, 'ADDRESS_CREATE_FAILED');
    return sendSuccess(res, data, 'Address saved.', 201);
  })
);

router.patch(
  '/addresses/:id',
  validate({ body: addressSchema.partial() }),
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    if (req.body.is_default) {
      await supabase.from('addresses').update({ is_default: false }).eq('user_id', req.user.id);
    }
    const { data, error } = await supabase
      .from('addresses')
      .update(req.body)
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .select('*')
      .single();
    if (error) throw new AppError(error.message, 400, 'ADDRESS_UPDATE_FAILED');
    return sendSuccess(res, data, 'Address updated.');
  })
);

router.delete(
  '/addresses/:id',
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    const { error } = await supabase
      .from('addresses')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user.id);
    if (error) throw new AppError(error.message, 400, 'ADDRESS_DELETE_FAILED');
    return sendSuccess(res, { deleted: true }, 'Address deleted.');
  })
);

// Admin: list all users, toggle status, and delete user
router.get(
  '/admin/all',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const supabase = requireSupabaseAdmin();
    const [{ data, error }, { data: allAddresses, error: addrError }] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, email, full_name, phone, avatar_url, role, is_active, is_logged_in, last_login_at, created_at')
        .order('is_logged_in', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase
        .from('addresses')
        .select('id, user_id, full_name, phone, address_line1, address_line2, landmark, city, state, postal_code, country, is_default, created_at')
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false }),
    ]);
    if (error) throw new AppError(error.message, 500, 'CUSTOMERS_FETCH_FAILED');
    if (addrError) throw new AppError(addrError.message, 500, 'ADDRESSES_FETCH_FAILED');

    const addressesByUser = new Map();
    for (const addr of allAddresses || []) {
      const list = addressesByUser.get(addr.user_id) || [];
      list.push(addr);
      addressesByUser.set(addr.user_id, list);
    }

    const sanitized = (data || []).map((u) => ({
      ...u,
      email: u.email?.endsWith('@phone.bookstore.local') ? null : u.email,
      addresses: addressesByUser.get(u.id) || [],
    }));
    return sendSuccess(res, sanitized);
  })
);

router.patch(
  '/admin/:id/status',
  requireAdmin,
  validate({ body: z.object({ is_active: z.boolean() }) }),
  asyncHandler(async (req, res) => {
    const supabase = requireSupabaseAdmin();
    const { data, error } = await supabase
      .from('profiles')
      .update({ is_active: req.body.is_active })
      .eq('id', req.params.id)
      .select('id, email, full_name, is_active')
      .single();
    if (error) throw new AppError(error.message, 400, 'CUSTOMER_UPDATE_FAILED');
    return sendSuccess(res, data, 'User status updated.');
  })
);

router.delete(
  '/admin/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user.id) {
      throw new AppError('You cannot delete your own admin account.', 400, 'CANNOT_DELETE_SELF');
    }
    const supabase = requireSupabaseAdmin();

    // Check if user has existing orders (orders.user_id is ON DELETE RESTRICT)
    const { count: orderCount } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', req.params.id);

    if ((orderCount || 0) > 0) {
      throw new AppError(
        'Cannot delete a user who has placed orders. Deactivate their account instead.',
        400,
        'USER_HAS_ORDERS'
      );
    }

    const { error: authError } = await supabase.auth.admin.deleteUser(req.params.id);
    if (authError) {
      throw new AppError(authError.message, 400, 'USER_DELETE_FAILED');
    }

    await supabase.from('profiles').delete().eq('id', req.params.id);
    return sendSuccess(res, { deleted: true, id: req.params.id }, 'User deleted from database.');
  })
);

export default router;
