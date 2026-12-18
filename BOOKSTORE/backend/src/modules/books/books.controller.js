import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess, sendPaginated } from '../../utils/response.js';
import { AppError } from '../../utils/AppError.js';
import * as booksService from './books.service.js';

export const getAll = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const result = await booksService.listBooks(req.query, { isAdmin });
  return sendPaginated(res, result.items, {
    page: result.page,
    limit: result.limit,
    total: result.total,
  });
});

export const getFeatured = asyncHandler(async (req, res) => {
  const result = await booksService.listBooks({ featured: 'true', limit: 8, page: 1, sort: 'latest' });
  return sendSuccess(res, result.items);
});

export const getBestsellers = asyncHandler(async (req, res) => {
  const result = await booksService.listBooks({ bestseller: 'true', limit: 8, page: 1, sort: 'popular' });
  return sendSuccess(res, result.items);
});

export const getTrending = asyncHandler(async (req, res) => {
  const result = await booksService.listBooks({ trending: 'true', limit: 8, page: 1, sort: 'popular' });
  return sendSuccess(res, result.items);
});

export const getNewArrivals = asyncHandler(async (req, res) => {
  const result = await booksService.listBooks({ limit: 8, page: 1, sort: 'latest' });
  return sendSuccess(res, result.items);
});

export const getDiscounted = asyncHandler(async (req, res) => {
  const result = await booksService.listBooks({ discounted: 'true', limit: 8, page: 1, sort: 'latest' });
  return sendSuccess(res, result.items);
});

export const getRecommended = asyncHandler(async (req, res) => {
  const result = await booksService.listBooks({ limit: 8, page: 1, sort: 'rating' });
  return sendSuccess(res, result.items);
});

export const getOne = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const book = await booksService.getBookByIdOrSlug(req.params.idOrSlug, { isAdmin });
  return sendSuccess(res, book);
});

export const getRelated = asyncHandler(async (req, res) => {
  const books = await booksService.getRelatedBooks(req.params.id);
  return sendSuccess(res, books);
});

export const getFilters = asyncHandler(async (_req, res) => {
  const filters = await booksService.getAvailableFilters();
  return sendSuccess(res, filters);
});

export const create = asyncHandler(async (req, res) => {
  const book = await booksService.createBook(req.body);
  return sendSuccess(res, book, 'Book created successfully.', 201);
});

export const update = asyncHandler(async (req, res) => {
  const book = await booksService.updateBook(req.params.id, req.body);
  return sendSuccess(res, book, 'Book updated successfully.');
});

export const remove = asyncHandler(async (req, res) => {
  const result = await booksService.deleteBook(req.params.id);
  return sendSuccess(res, result, 'Book deleted successfully.');
});

export const uploadCover = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Cover image file is required.', 400, 'FILE_REQUIRED');
  const book = await booksService.uploadBookCover(req.params.id, req.file);
  return sendSuccess(res, book, 'Cover uploaded.');
});

export const uploadGallery = asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    throw new AppError('At least one image file is required.', 400, 'FILE_REQUIRED');
  }
  const images = await booksService.uploadBookGalleryImages(req.params.id, req.files);
  return sendSuccess(res, images, 'Gallery images uploaded.');
});

export const uploadPreview = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Preview PDF file is required.', 400, 'FILE_REQUIRED');
  const preview = await booksService.uploadBookPreviewPdf(req.params.id, req.file, req.body);
  return sendSuccess(res, preview, 'Preview PDF uploaded.');
});

export const configurePreview = asyncHandler(async (req, res) => {
  const preview = await booksService.updateBookPreviewConfig(req.params.id, req.body);
  return sendSuccess(res, preview, 'Preview configuration updated.');
});

export const uploadDigitalPdf = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Digital PDF file is required.', 400, 'FILE_REQUIRED');
  const result = await booksService.uploadDigitalBookPdf(req.params.id, req.file);
  return sendSuccess(res, result, 'Digital book PDF uploaded securely.');
});
