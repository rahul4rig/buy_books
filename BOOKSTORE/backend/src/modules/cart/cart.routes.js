import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as cartController from './cart.controller.js';
import { addCartItemSchema, updateCartItemSchema } from './cart.validation.js';

const router = Router();

router.use(authenticate);

router.get('/', cartController.getCart);
router.post('/items', validate({ body: addCartItemSchema }), cartController.addItem);
router.patch('/items/:itemId', validate({ body: updateCartItemSchema }), cartController.updateItem);
router.delete('/items/:itemId', cartController.removeItem);
router.delete('/', cartController.clear);

export default router;
