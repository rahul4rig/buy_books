import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as inventoryController from './inventory.controller.js';
import { updateInventorySchema } from './inventory.validation.js';

const router = Router();

router.get('/', authenticate, requireAdmin, inventoryController.getAll);
router.patch(
  '/:bookId',
  authenticate,
  requireAdmin,
  validate({ body: updateInventorySchema }),
  inventoryController.update
);

export default router;
