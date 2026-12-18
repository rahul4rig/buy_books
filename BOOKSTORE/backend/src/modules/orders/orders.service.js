import crypto from 'node:crypto';
import { requireSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';
import { computeCartTotals } from '../../utils/pricing.js';
import { assertStockAvailable } from '../inventory/inventory.service.js';
import { validateCoupon } from '../coupons/coupons.service.js';

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${datePart}-${randPart}`;
}

export async function createOrder(userId, payload) {
  const supabase = requireSupabaseAdmin();
  const { address_id, address, coupon_code, notes, direct_items } = payload;

  let rawItems = [];

  if (direct_items && direct_items.length > 0) {
    const bookIds = direct_items.map((i) => i.book_id);
    const { data: books, error } = await supabase
      .from('books')
      .select('id, title, author, cover_url, price, discount_percent, digital_price, format, is_published')
      .in('id', bookIds)
      .eq('is_published', true);

    if (error) throw new AppError(error.message, 500, 'ORDER_BOOKS_FETCH_FAILED');

    const bookMap = new Map((books || []).map((b) => [b.id, b]));
    rawItems = direct_items.map((item) => {
      const book = bookMap.get(item.book_id);
      if (!book) throw new AppError('One or more selected books are unavailable.', 404, 'BOOK_NOT_FOUND');
      return {
        book_id: item.book_id,
        format: item.format,
        quantity: item.format === 'digital' ? 1 : item.quantity,
        book,
      };
    });
  } else {
    const { data: cart } = await supabase.from('carts').select('id').eq('user_id', userId).maybeSingle();
    if (!cart) throw new AppError('Your shopping cart is empty.', 400, 'EMPTY_CART');

    const { data: cartItems, error } = await supabase
      .from('cart_items')
      .select('book_id, format, quantity, book:books(id, title, author, cover_url, price, discount_percent, digital_price, format, is_published)')
      .eq('cart_id', cart.id);

    if (error) throw new AppError(error.message, 500, 'CART_FETCH_FAILED');
    rawItems = (cartItems || []).filter((i) => i.book && i.book.is_published);
  }

  if (rawItems.length === 0) {
    throw new AppError('Cannot create an order with no items.', 400, 'EMPTY_ORDER');
  }

  // Validate stock for all physical items
  for (const item of rawItems) {
    if (item.book.format !== 'both' && item.book.format !== item.format) {
      throw new AppError(`${item.book.title} is not available in ${item.format} format.`, 400, 'INVALID_FORMAT');
    }
    if (item.format === 'physical') {
      await assertStockAvailable(item.book_id, item.quantity);
    }
  }

  const { data: settings } = await supabase.from('store_settings').select('*').eq('id', 1).maybeSingle();

  // First compute subtotal to validate coupon minimum
  const preCouponTotals = computeCartTotals(rawItems, settings || {}, null);

  let coupon = null;
  if (coupon_code) {
    coupon = await validateCoupon(coupon_code, preCouponTotals.subtotal);
  }

  const totals = computeCartTotals(rawItems, settings || {}, coupon);

  // Resolve shipping address if physical items exist
  let addressSnapshot = address || null;
  if (!addressSnapshot && address_id) {
    const { data: savedAddr } = await supabase
      .from('addresses')
      .select('*')
      .eq('id', address_id)
      .eq('user_id', userId)
      .maybeSingle();
    if (!savedAddr) throw new AppError('Selected address not found.', 404, 'ADDRESS_NOT_FOUND');
    addressSnapshot = savedAddr;
  }

  if (totals.hasPhysicalItem && !addressSnapshot) {
    throw new AppError('Delivery address is required for physical book orders.', 400, 'ADDRESS_REQUIRED');
  }

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      order_number: generateOrderNumber(),
      user_id: userId,
      address_snapshot: addressSnapshot,
      coupon_id: coupon?.id || null,
      coupon_code: coupon?.code || null,
      subtotal: totals.subtotal,
      discount_amount: totals.couponDiscount,
      shipping_amount: totals.shippingAmount,
      total_amount: totals.totalAmount,
      status: 'pending',
      payment_status: 'pending',
      notes: notes || null,
    })
    .select('*')
    .single();

  if (orderError) throw new AppError(orderError.message, 400, 'ORDER_CREATE_FAILED');

  const orderItemsPayload = totals.items.map((item) => ({
    order_id: order.id,
    book_id: item.book_id,
    title_snapshot: item.book.title,
    author_snapshot: item.book.author,
    cover_snapshot: item.book.cover_url,
    format: item.format,
    unit_price: item.unit_price,
    discount_percent: item.discount_percent,
    quantity: item.quantity,
    line_total: item.line_total,
  }));

  const { error: itemsError } = await supabase.from('order_items').insert(orderItemsPayload);
  if (itemsError) throw new AppError(itemsError.message, 400, 'ORDER_ITEMS_FAILED');

  if (totals.hasPhysicalItem) {
    await supabase.from('shipments').insert({
      order_id: order.id,
      status: 'pending',
    });
  }

  return getOrderDetails(userId, order.id, false);
}

export async function getCustomerOrders(userId) {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*), shipments(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new AppError(error.message, 500, 'ORDERS_FETCH_FAILED');
  return data || [];
}

export async function getOrderDetails(userId, orderId, isAdmin = false) {
  const supabase = requireSupabaseAdmin();
  let query = supabase
    .from('orders')
    .select('*, order_items(*), payments(*), shipments(*), customer:profiles(id, email, full_name, phone)')
    .eq('id', orderId);

  if (!isAdmin) {
    query = query.eq('user_id', userId);
  }

  const { data, error } = await query.maybeSingle();
  if (error) throw new AppError(error.message, 500, 'ORDER_FETCH_FAILED');
  if (!data) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  return data;
}

export async function listAdminOrders({ status, q } = {}) {
  const supabase = requireSupabaseAdmin();
  let query = supabase
    .from('orders')
    .select('*, order_items(*), shipments(*), customer:profiles(id, email, full_name)')
    .order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);
  if (q) query = query.ilike('order_number', `%${q}%`);

  const { data, error } = await query;
  if (error) throw new AppError(error.message, 500, 'ADMIN_ORDERS_FETCH_FAILED');
  return data || [];
}

export async function updateOrderStatus(orderId, status) {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId)
    .select('*')
    .single();

  if (error) throw new AppError(error.message, 400, 'ORDER_STATUS_UPDATE_FAILED');
  return data;
}

export async function cancelOrder(userId, orderId, isAdmin = false) {
  const order = await getOrderDetails(userId, orderId, isAdmin);
  if (['shipped', 'delivered', 'cancelled', 'refunded'].includes(order.status)) {
    throw new AppError(`Cannot cancel an order that is already ${order.status}.`, 400, 'ORDER_CANCEL_DENIED');
  }

  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .update({ status: 'cancelled' })
    .eq('id', orderId)
    .select('*')
    .single();

  if (error) throw new AppError(error.message, 400, 'ORDER_CANCEL_FAILED');
  return data;
}
