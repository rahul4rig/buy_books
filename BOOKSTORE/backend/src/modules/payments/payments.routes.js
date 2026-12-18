import { Router } from 'express';
import express from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as paymentsController from './payments.controller.js';
import {
  createPaymentOrderSchema,
  verifyPaymentSchema,
  refundPaymentSchema,
} from './payments.validation.js';

const router = Router();

// Webhook uses raw body for Razorpay HMAC verification
router.post('/webhook', express.raw({ type: 'application/json' }), paymentsController.webhook);

router.use(authenticate);
router.get('/', paymentsController.list);
router.post('/create-order', validate({ body: createPaymentOrderSchema }), paymentsController.createOrder);
router.post('/verify', validate({ body: verifyPaymentSchema }), paymentsController.verify);
router.post(
  '/:id/refund',
  requireAdmin,
  validate({ body: refundPaymentSchema }),
  paymentsController.refund
);

export default router;
