import { requireSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';
import { computeCartTotals } from '../../utils/pricing.js';
import { assertStockAvailable } from '../inventory/inventory.service.js';

async function getOrCreateCart(userId) {
  const supabase = requireSupabaseAdmin();
  const { data: existing } = await supabase
    .from('carts')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (existing) return existing;

  const { data: created, error } = await supabase
    .from('carts')
    .insert({ user_id: userId })
    .select('id')
    .single();

  if (error) throw new AppError(error.message, 500, 'CART_CREATE_FAILED');
  return created;
}

export async function getCart(userId) {
  const supabase = requireSupabaseAdmin();
  const cart = await getOrCreateCart(userId);

  const [{ data: items, error }, { data: settings }] = await Promise.all([
    supabase
      .from('cart_items')
      .select(`
        id, book_id, format, quantity, created_at,
        book:books(id, title, slug, author, cover_url, price, discount_percent, digital_price, format, is_published, inventory(stock_quantity, reserved_quantity))
      `)
      .eq('cart_id', cart.id)
      .order('created_at', { ascending: true }),
    supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
  ]);

  if (error) throw new AppError(error.message, 500, 'CART_FETCH_FAILED');

  const validItems = (items || []).filter((item) => item.book && item.book.is_published);
  const totals = computeCartTotals(validItems, settings || {});

  return {
    cartId: cart.id,
    ...totals,
  };
}

export async function addToCart(userId, { book_id, format, quantity }) {
  const supabase = requireSupabaseAdmin();
  const cart = await getOrCreateCart(userId);

  const { data: book, error: bookError } = await supabase
    .from('books')
    .select('id, format, is_published')
    .eq('id', book_id)
    .maybeSingle();

  if (bookError || !book || !book.is_published) {
    throw new AppError('Book not found.', 404, 'BOOK_NOT_FOUND');
  }

  if (book.format !== 'both' && book.format !== format) {
    throw new AppError(`This book is only available in ${book.format} format.`, 400, 'INVALID_FORMAT');
  }

  const finalQty = format === 'digital' ? 1 : quantity;

  const { data: existingItem } = await supabase
    .from('cart_items')
    .select('id, quantity')
    .eq('cart_id', cart.id)
    .eq('book_id', book_id)
    .eq('format', format)
    .maybeSingle();

  const nextQty = existingItem ? (format === 'digital' ? 1 : existingItem.quantity + finalQty) : finalQty;

  if (format === 'physical') {
    await assertStockAvailable(book_id, nextQty);
  }

  if (existingItem) {
    const { error } = await supabase
      .from('cart_items')
      .update({ quantity: nextQty })
      .eq('id', existingItem.id);
    if (error) throw new AppError(error.message, 400, 'CART_UPDATE_FAILED');
  } else {
    const { error } = await supabase.from('cart_items').insert({
      cart_id: cart.id,
      book_id,
      format,
      quantity: nextQty,
    });
    if (error) throw new AppError(error.message, 400, 'CART_ADD_FAILED');
  }

  return getCart(userId);
}

export async function updateCartItemQuantity(userId, itemId, quantity) {
  const supabase = requireSupabaseAdmin();
  const cart = await getOrCreateCart(userId);

  const { data: item } = await supabase
    .from('cart_items')
    .select('id, book_id, format')
    .eq('id', itemId)
    .eq('cart_id', cart.id)
    .maybeSingle();

  if (!item) throw new AppError('Cart item not found.', 404, 'CART_ITEM_NOT_FOUND');

  if (item.format === 'physical') {
    await assertStockAvailable(item.book_id, quantity);
  }

  const nextQty = item.format === 'digital' ? 1 : quantity;
  const { error } = await supabase.from('cart_items').update({ quantity: nextQty }).eq('id', item.id);
  if (error) throw new AppError(error.message, 400, 'CART_UPDATE_FAILED');

  return getCart(userId);
}

export async function removeCartItem(userId, itemId) {
  const supabase = requireSupabaseAdmin();
  const cart = await getOrCreateCart(userId);

  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('id', itemId)
    .eq('cart_id', cart.id);

  if (error) throw new AppError(error.message, 400, 'CART_REMOVE_FAILED');
  return getCart(userId);
}

export async function clearCart(userId) {
  const supabase = requireSupabaseAdmin();
  const cart = await getOrCreateCart(userId);

  const { error } = await supabase.from('cart_items').delete().eq('cart_id', cart.id);
  if (error) throw new AppError(error.message, 400, 'CART_CLEAR_FAILED');
  return getCart(userId);
}
