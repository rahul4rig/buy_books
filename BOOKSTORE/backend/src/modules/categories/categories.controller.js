import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as categoriesService from './categories.service.js';

export const getAll = asyncHandler(async (req, res) => {
  const includeInactive = req.query.includeInactive === 'true' && req.user?.role === 'admin';
  const categories = await categoriesService.listCategories({ includeInactive });
  return sendSuccess(res, categories);
});

export const create = asyncHandler(async (req, res) => {
  const category = await categoriesService.createCategory(req.body);
  return sendSuccess(res, category, 'Category created.', 201);
});

export const update = asyncHandler(async (req, res) => {
  const category = await categoriesService.updateCategory(req.params.id, req.body);
  return sendSuccess(res, category, 'Category updated.');
});

export const remove = asyncHandler(async (req, res) => {
  const result = await categoriesService.deleteCategory(req.params.id);
  return sendSuccess(res, result, 'Category deleted.');
});
