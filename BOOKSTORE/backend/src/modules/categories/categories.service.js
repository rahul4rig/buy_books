import { requireSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';

const toSlug = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export async function listCategories({ includeInactive = false } = {}) {
  const supabase = requireSupabaseAdmin();
  let query = supabase.from('categories').select('*').order('sort_order', { ascending: true }).order('name');
  if (!includeInactive) {
    query = query.eq('is_active', true);
  }
  const { data, error } = await query;
  if (error) throw new AppError(error.message, 500, 'CATEGORY_FETCH_FAILED');
  return data || [];
}

export async function createCategory(payload) {
  const supabase = requireSupabaseAdmin();
  const slug = payload.slug ? toSlug(payload.slug) : toSlug(payload.name);
  const { data, error } = await supabase
    .from('categories')
    .insert({ ...payload, slug })
    .select('*')
    .single();
  if (error) throw new AppError(error.message, 400, 'CATEGORY_CREATE_FAILED');
  return data;
}

export async function updateCategory(id, payload) {
  const supabase = requireSupabaseAdmin();
  const updates = { ...payload };
  if (updates.name && !updates.slug) {
    updates.slug = toSlug(updates.name);
  }
  const { data, error } = await supabase
    .from('categories')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new AppError(error.message, 400, 'CATEGORY_UPDATE_FAILED');
  return data;
}

export async function deleteCategory(id) {
  const supabase = requireSupabaseAdmin();
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw new AppError(error.message, 400, 'CATEGORY_DELETE_FAILED');
  return { deleted: true };
}
