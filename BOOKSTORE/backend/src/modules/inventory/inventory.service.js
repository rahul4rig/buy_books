import { requireSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';

export async function listInventory({ lowStockOnly = false } = {}) {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase
    .from('inventory')
    .select('*, book:books(id, title, author, isbn, format, cover_url, is_published)')
    .order('stock_quantity', { ascending: true });

  if (error) throw new AppError(error.message, 500, 'INVENTORY_FETCH_FAILED');

  const items = (data || []).map((row) => ({
    ...row,
    available_quantity: Math.max(0, (row.stock_quantity || 0) - (row.reserved_quantity || 0)),
    is_low_stock: row.stock_quantity <= row.low_stock_threshold,
  }));

  if (lowStockOnly) {
    return items.filter((item) => item.is_low_stock);
  }
  return items;
}

export async function updateBookInventory(bookId, payload) {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase
    .from('inventory')
    .upsert({ book_id: bookId, ...payload }, { onConflict: 'book_id' })
    .select('*')
    .single();

  if (error) throw new AppError(error.message, 400, 'INVENTORY_UPDATE_FAILED');
  return data;
}

export async function assertStockAvailable(bookId, requestedQuantity) {
  const supabase = requireSupabaseAdmin();
  const { data: inv, error } = await supabase
    .from('inventory')
    .select('stock_quantity, reserved_quantity')
    .eq('book_id', bookId)
    .maybeSingle();

  if (error) throw new AppError(error.message, 500, 'INVENTORY_CHECK_FAILED');

  const available = inv ? Math.max(0, inv.stock_quantity - inv.reserved_quantity) : 0;
  if (available < requestedQuantity) {
    throw new AppError(
      `Insufficient stock. Only ${available} unit(s) available.`,
      400,
      'INSUFFICIENT_STOCK'
    );
  }
  return available;
}
