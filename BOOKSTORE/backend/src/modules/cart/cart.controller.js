import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as cartService from './cart.service.js';

export const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user.id);
  return sendSuccess(res, cart);
});

export const addItem = asyncHandler(async (req, res) => {
  const cart = await cartService.addToCart(req.user.id, req.body);
  return sendSuccess(res, cart, 'Item added to cart.', 201);
});

export const updateItem = asyncHandler(async (req, res) => {
  const cart = await cartService.updateCartItemQuantity(req.user.id, req.params.itemId, req.body.quantity);
  return sendSuccess(res, cart, 'Cart updated.');
});

export const removeItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeCartItem(req.user.id, req.params.itemId);
  return sendSuccess(res, cart, 'Item removed from cart.');
});

export const clear = asyncHandler(async (req, res) => {
  const cart = await cartService.clearCart(req.user.id);
  return sendSuccess(res, cart, 'Cart cleared.');
});
