import crypto from 'node:crypto';
import { requireSupabaseAdmin } from '../../config/supabase.js';
import { requireRazorpay } from '../../config/razorpay.js';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';

function verifyHmacSignature(payload, expectedSignature, secret) {
  const generated = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const a = Buffer.from(generated, 'utf8');
  const b = Buffer.from(expectedSignature || '', 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function fulfillPaidOrder(orderId) {
  const supabase = requireSupabaseAdmin();

  const { data: order, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', orderId)
    .single();

  if (error || !order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  // Guard against duplicate fulfillment
  if (order.payment_status === 'paid') {
    return;
  }

  // Update order status
  await supabase
    .from('orders')
    .update({ payment_status: 'paid', status: 'confirmed' })
    .eq('id', order.id);

  // Process each item: decrement physical stock, increment sales, grant digital purchases
  for (const item of order.order_items || []) {
    const { data: book } = await supabase
      .from('books')
      .select('sales_count')
      .eq('id', item.book_id)
      .maybeSingle();

    await supabase
      .from('books')
      .update({ sales_count: (book?.sales_count || 0) + item.quantity })
      .eq('id', item.book_id);

    if (item.format === 'physical') {
      const { data: inv } = await supabase
        .from('inventory')
        .select('stock_quantity')
        .eq('book_id', item.book_id)
        .maybeSingle();

      if (inv) {
        const nextStock = Math.max(0, inv.stock_quantity - item.quantity);
        await supabase
          .from('inventory')
          .update({ stock_quantity: nextStock })
          .eq('book_id', item.book_id);
      }
    }

    if (item.format === 'digital') {
      await supabase.from('digital_purchases').upsert(
        {
          user_id: order.user_id,
          book_id: item.book_id,
          order_id: order.id,
        },
        { onConflict: 'user_id,book_id' }
      );
    }
  }

  // Increment coupon used_count if applied
  if (order.coupon_id) {
    const { data: coupon } = await supabase
      .from('coupons')
      .select('used_count')
      .eq('id', order.coupon_id)
      .maybeSingle();
    if (coupon) {
      await supabase
        .from('coupons')
        .update({ used_count: (coupon.used_count || 0) + 1 })
        .eq('id', order.coupon_id);
    }
  }

  // Clear customer's cart
  const { data: cart } = await supabase
    .from('carts')
    .select('id')
    .eq('user_id', order.user_id)
    .maybeSingle();

  if (cart) {
    await supabase.from('cart_items').delete().eq('cart_id', cart.id);
  }
}

export async function createRazorpayOrder(userId, orderId, idempotencyKey = null) {
  const supabase = requireSupabaseAdmin();
  const razorpay = requireRazorpay();

  if (idempotencyKey) {
    const { data: idempotentPayment } = await supabase
      .from('payments')
      .select('*, order:orders(order_number)')
      .eq('idempotency_key', idempotencyKey)
      .eq('user_id', userId)
      .maybeSingle();

    if (idempotentPayment?.razorpay_order_id) {
      return {
        razorpay_order_id: idempotentPayment.razorpay_order_id,
        amount: Math.round(Number(idempotentPayment.amount) * 100),
        currency: idempotentPayment.currency || 'INR',
        key_id: env.RAZORPAY_KEY_ID,
        order_number: idempotentPayment.order?.order_number,
        idempotent: true,
      };
    }
  }

  const { data: order, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  if (order.payment_status === 'paid') {
    throw new AppError('This order has already been paid.', 400, 'ALREADY_PAID');
  }

  // Reuse an existing pending Razorpay order for the same order_id to prevent duplicates
  const { data: pendingPayment } = await supabase
    .from('payments')
    .select('*')
    .eq('order_id', order.id)
    .eq('user_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (pendingPayment?.razorpay_order_id) {
    return {
      razorpay_order_id: pendingPayment.razorpay_order_id,
      amount: Math.round(Number(order.total_amount) * 100),
      currency: pendingPayment.currency || 'INR',
      key_id: env.RAZORPAY_KEY_ID,
      order_number: order.order_number,
      idempotent: true,
    };
  }

  const amountPaise = Math.round(Number(order.total_amount) * 100);
  if (amountPaise <= 0) {
    throw new AppError('Order total must be greater than zero.', 400, 'INVALID_AMOUNT');
  }

  const rzpOrder = await razorpay.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: order.order_number,
    notes: {
      order_id: order.id,
      user_id: userId,
    },
  });

  await supabase.from('payments').insert({
    order_id: order.id,
    user_id: userId,
    provider: 'razorpay',
    razorpay_order_id: rzpOrder.id,
    amount: order.total_amount,
    currency: 'INR',
    status: 'pending',
    idempotency_key: idempotencyKey || null,
  });

  return {
    razorpay_order_id: rzpOrder.id,
    amount: rzpOrder.amount,
    currency: rzpOrder.currency,
    key_id: env.RAZORPAY_KEY_ID,
    order_number: order.order_number,
    idempotent: false,
  };
}

export async function verifyPaymentSignature(
  userId,
  { order_id, razorpay_order_id, razorpay_payment_id, razorpay_signature }
) {
  const supabase = requireSupabaseAdmin();

  if (!env.RAZORPAY_KEY_SECRET) {
    throw new AppError('Razorpay secret is not configured.', 503, 'RAZORPAY_NOT_CONFIGURED');
  }

  const { data: existingPayment } = await supabase
    .from('payments')
    .select('*')
    .eq('order_id', order_id)
    .eq('razorpay_order_id', razorpay_order_id)
    .maybeSingle();

  if (!existingPayment || existingPayment.user_id !== userId) {
    throw new AppError('Payment record not found.', 404, 'PAYMENT_NOT_FOUND');
  }

  if (existingPayment.status === 'paid') {
    return { verified: true, duplicate: true, order_id };
  }

  const isValid = verifyHmacSignature(
    `${razorpay_order_id}|${razorpay_payment_id}`,
    razorpay_signature,
    env.RAZORPAY_KEY_SECRET
  );

  if (!isValid) {
    await supabase
      .from('payments')
      .update({ status: 'failed', razorpay_payment_id, razorpay_signature })
      .eq('id', existingPayment.id);

    await supabase.from('orders').update({ payment_status: 'failed' }).eq('id', order_id);

    throw new AppError('Payment signature verification failed.', 400, 'INVALID_SIGNATURE');
  }

  await supabase
    .from('payments')
    .update({
      status: 'paid',
      razorpay_payment_id,
      razorpay_signature,
    })
    .eq('id', existingPayment.id);

  await fulfillPaidOrder(order_id);

  return { verified: true, duplicate: false, order_id };
}

export async function handleWebhook(rawBody, signatureHeader) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) {
    throw new AppError('Razorpay webhook secret is not configured.', 503, 'RAZORPAY_NOT_CONFIGURED');
  }

  const bodyString = typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8');
  const isValid = verifyHmacSignature(bodyString, signatureHeader, env.RAZORPAY_WEBHOOK_SECRET);

  if (!isValid) {
    throw new AppError('Invalid webhook signature.', 400, 'INVALID_WEBHOOK_SIGNATURE');
  }

  const event = JSON.parse(bodyString);
  const supabase = requireSupabaseAdmin();
  const paymentEntity = event?.payload?.payment?.entity;

  if (!paymentEntity) return { ignored: true };

  const { order_id: razorpayOrderId, id: razorpayPaymentId } = paymentEntity;

  const { data: payment } = await supabase
    .from('payments')
    .select('*')
    .eq('razorpay_order_id', razorpayOrderId)
    .maybeSingle();

  if (!payment) return { ignored: true };

  if (event.event === 'payment.captured' && payment.status !== 'paid') {
    await supabase
      .from('payments')
      .update({
        status: 'paid',
        razorpay_payment_id: razorpayPaymentId,
        raw_payload: event,
      })
      .eq('id', payment.id);

    await fulfillPaidOrder(payment.order_id);
  } else if (event.event === 'payment.failed' && payment.status === 'pending') {
    await supabase
      .from('payments')
      .update({
        status: 'failed',
        razorpay_payment_id: razorpayPaymentId,
        raw_payload: event,
      })
      .eq('id', payment.id);

    await supabase.from('orders').update({ payment_status: 'failed' }).eq('id', payment.order_id);
  }

  return { processed: true, event: event.event };
}

export async function refundPayment(paymentId, { amount, notes } = {}) {
  const supabase = requireSupabaseAdmin();
  const razorpay = requireRazorpay();

  const { data: payment, error } = await supabase
    .from('payments')
    .select('*')
    .eq('id', paymentId)
    .single();

  if (error || !payment) throw new AppError('Payment not found.', 404, 'PAYMENT_NOT_FOUND');
  if (payment.status !== 'paid' || !payment.razorpay_payment_id) {
    throw new AppError('Only paid Razorpay transactions can be refunded.', 400, 'REFUND_NOT_ALLOWED');
  }

  const refundAmount = amount ? Number(amount) : Number(payment.amount);
  const refund = await razorpay.payments.refund(payment.razorpay_payment_id, {
    amount: Math.round(refundAmount * 100),
    notes: notes ? { reason: notes } : undefined,
  });

  await supabase
    .from('payments')
    .update({
      status: 'refunded',
      refund_id: refund.id,
      refund_amount: refundAmount,
    })
    .eq('id', payment.id);

  await supabase
    .from('orders')
    .update({ status: 'refunded', payment_status: 'refunded' })
    .eq('id', payment.order_id);

  return { refunded: true, refund_id: refund.id, amount: refundAmount };
}

export async function listPayments({ userId, isAdmin = false } = {}) {
  const supabase = requireSupabaseAdmin();
  let query = supabase
    .from('payments')
    .select('*, order:orders(id, order_number, status, total_amount), customer:profiles(id, email, full_name)')
    .order('created_at', { ascending: false });

  if (!isAdmin && userId) {
    query = query.eq('user_id', userId);
  }

  const { data, error } = await query;
  if (error) throw new AppError(error.message, 500, 'PAYMENTS_FETCH_FAILED');
  return data || [];
}
