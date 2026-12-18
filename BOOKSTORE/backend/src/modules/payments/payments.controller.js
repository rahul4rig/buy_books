import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as paymentsService from './payments.service.js';

export const createOrder = asyncHandler(async (req, res) => {
  const idempotencyKey = req.headers['idempotency-key'] || req.body.idempotency_key || null;
  const result = await paymentsService.createRazorpayOrder(
    req.user.id,
    req.body.order_id,
    idempotencyKey
  );
  return sendSuccess(res, result, 'Razorpay payment order created.');
});

export const verify = asyncHandler(async (req, res) => {
  const result = await paymentsService.verifyPaymentSignature(req.user.id, req.body);
  return sendSuccess(res, result, 'Payment verified successfully.');
});

export const webhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const result = await paymentsService.handleWebhook(req.body, signature);
  return sendSuccess(res, result, 'Webhook processed.');
});

export const refund = asyncHandler(async (req, res) => {
  const result = await paymentsService.refundPayment(req.params.id, req.body);
  return sendSuccess(res, result, 'Refund processed.');
});

export const list = asyncHandler(async (req, res) => {
  const payments = await paymentsService.listPayments({
    userId: req.user.id,
    isAdmin: req.user.role === 'admin',
  });
  return sendSuccess(res, payments);
});
