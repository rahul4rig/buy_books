import { requireSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';

export async function validateCoupon(code, subtotal = 0) {
  const supabase = requireSupabaseAdmin();
  const normalized = code.trim().toUpperCase();

  const { data: coupon, error } = await supabase
    .from('coupons')
    .select('*')
    .eq('code', normalized)
    .maybeSingle();

  if (error || !coupon) {
    throw new AppError('Invalid coupon code.', 404, 'COUPON_INVALID');
  }
  if (!coupon.is_active) {
    throw new AppError('This coupon is no longer active.', 400, 'COUPON_INACTIVE');
  }
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    throw new AppError('This coupon has expired.', 400, 'COUPON_EXPIRED');
  }
  if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) {
    throw new AppError('This coupon has reached its usage limit.', 400, 'COUPON_LIMIT_REACHED');
  }
  if (subtotal < Number(coupon.min_order_amount || 0)) {
    throw new AppError(
      `Minimum order amount of ₹${coupon.min_order_amount} is required for this coupon.`,
      400,
      'COUPON_MIN_AMOUNT'
    );
  }

  return coupon;
}

export async function listCoupons() {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase
    .from('coupons')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new AppError(error.message, 500, 'COUPONS_FETCH_FAILED');
  return data || [];
}

export async function createCoupon(payload) {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase.from('coupons').insert(payload).select('*').single();
  if (error) throw new AppError(error.message, 400, 'COUPON_CREATE_FAILED');
  return data;
}

export async function updateCoupon(id, payload) {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase.from('coupons').update(payload).eq('id', id).select('*').single();
  if (error) throw new AppError(error.message, 400, 'COUPON_UPDATE_FAILED');
  return data;
}

export async function deleteCoupon(id) {
  const supabase = requireSupabaseAdmin();
  const { error } = await supabase.from('coupons').delete().eq('id', id);
  if (error) throw new AppError(error.message, 400, 'COUPON_DELETE_FAILED');
  return { deleted: true };
}
