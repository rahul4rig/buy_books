import { Router } from 'express';
import { authenticate, optionalAuth, requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as categoriesController from './categories.controller.js';
import { createCategorySchema, updateCategorySchema } from './categories.validation.js';

const router = Router();

router.get('/', optionalAuth, categoriesController.getAll);
router.post('/', authenticate, requireAdmin, validate({ body: createCategorySchema }), categoriesController.create);
router.patch('/:id', authenticate, requireAdmin, validate({ body: updateCategorySchema }), categoriesController.update);
router.delete('/:id', authenticate, requireAdmin, categoriesController.remove);

export default router;
