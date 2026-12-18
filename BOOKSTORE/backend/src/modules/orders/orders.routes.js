import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as ordersController from './orders.controller.js';
import { createOrderSchema, updateOrderStatusSchema } from './orders.validation.js';

const router = Router();

router.use(authenticate);

router.post('/', validate({ body: createOrderSchema }), ordersController.create);
router.get('/my', ordersController.getMyOrders);
router.get('/admin/all', requireAdmin, ordersController.adminList);
router.get('/:id', ordersController.getOne);
router.post('/:id/cancel', ordersController.cancel);
router.patch(
  '/:id/status',
  requireAdmin,
  validate({ body: updateOrderStatusSchema }),
  ordersController.adminUpdateStatus
);

export default router;
