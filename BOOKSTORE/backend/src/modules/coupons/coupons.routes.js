import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as couponsService from './coupons.service.js';
import {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
} from './coupons.validation.js';

const router = Router();

router.post(
  '/validate',
  authenticate,
  validate({ body: validateCouponSchema }),
  asyncHandler(async (req, res) => {
    const coupon = await couponsService.validateCoupon(req.body.code, req.body.subtotal);
    return sendSuccess(res, coupon, 'Coupon is valid.');
  })
);

router.get(
  '/',
  authenticate,
  requireAdmin,
  asyncHandler(async (_req, res) => sendSuccess(res, await couponsService.listCoupons()))
);

router.post(
  '/',
  authenticate,
  requireAdmin,
  validate({ body: createCouponSchema }),
  asyncHandler(async (req, res) =>
    sendSuccess(res, await couponsService.createCoupon(req.body), 'Coupon created.', 201)
  )
);

router.patch(
  '/:id',
  authenticate,
  requireAdmin,
  validate({ body: updateCouponSchema }),
  asyncHandler(async (req, res) =>
    sendSuccess(res, await couponsService.updateCoupon(req.params.id, req.body), 'Coupon updated.')
  )
);

router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  asyncHandler(async (req, res) =>
    sendSuccess(res, await couponsService.deleteCoupon(req.params.id), 'Coupon deleted.')
  )
);

export default router;
