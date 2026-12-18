import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as inventoryService from './inventory.service.js';

export const getAll = asyncHandler(async (req, res) => {
  const lowStockOnly = req.query.lowStock === 'true';
  const items = await inventoryService.listInventory({ lowStockOnly });
  return sendSuccess(res, items);
});

export const update = asyncHandler(async (req, res) => {
  const updated = await inventoryService.updateBookInventory(req.params.bookId, req.body);
  return sendSuccess(res, updated, 'Inventory updated.');
});
