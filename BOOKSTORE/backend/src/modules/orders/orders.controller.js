import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as ordersService from './orders.service.js';

export const create = asyncHandler(async (req, res) => {
  const order = await ordersService.createOrder(req.user.id, req.body);
  return sendSuccess(res, order, 'Order created.', 201);
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await ordersService.getCustomerOrders(req.user.id);
  return sendSuccess(res, orders);
});

export const getOne = asyncHandler(async (req, res) => {
  const order = await ordersService.getOrderDetails(req.user.id, req.params.id, req.user.role === 'admin');
  return sendSuccess(res, order);
});

export const cancel = asyncHandler(async (req, res) => {
  const order = await ordersService.cancelOrder(req.user.id, req.params.id, req.user.role === 'admin');
  return sendSuccess(res, order, 'Order cancelled.');
});

export const adminList = asyncHandler(async (req, res) => {
  const orders = await ordersService.listAdminOrders(req.query);
  return sendSuccess(res, orders);
});

export const adminUpdateStatus = asyncHandler(async (req, res) => {
  const order = await ordersService.updateOrderStatus(req.params.id, req.body.status);
  return sendSuccess(res, order, 'Order status updated.');
});
