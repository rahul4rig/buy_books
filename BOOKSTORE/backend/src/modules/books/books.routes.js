import { Router } from 'express';
import { authenticate, optionalAuth, requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { uploadSingleImage, uploadMultipleImages, uploadPdf } from '../../middleware/upload.js';
import * as booksController from './books.controller.js';
import {
  listBooksQuerySchema,
  createBookSchema,
  updateBookSchema,
  previewConfigSchema,
} from './books.validation.js';

const router = Router();

// Public discovery routes
router.get('/', optionalAuth, validate({ query: listBooksQuerySchema }), booksController.getAll);
router.get('/featured', booksController.getFeatured);
router.get('/bestsellers', booksController.getBestsellers);
router.get('/trending', booksController.getTrending);
router.get('/new-arrivals', booksController.getNewArrivals);
router.get('/discounted', booksController.getDiscounted);
router.get('/recommended', booksController.getRecommended);
router.get('/filters', booksController.getFilters);
router.get('/:id/related', booksController.getRelated);
router.get('/:idOrSlug', optionalAuth, booksController.getOne);

// Admin book management routes
router.post('/', authenticate, requireAdmin, validate({ body: createBookSchema }), booksController.create);
router.patch('/:id', authenticate, requireAdmin, validate({ body: updateBookSchema }), booksController.update);
router.delete('/:id', authenticate, requireAdmin, booksController.remove);
router.post('/:id/cover', authenticate, requireAdmin, uploadSingleImage, booksController.uploadCover);
router.post('/:id/images', authenticate, requireAdmin, uploadMultipleImages, booksController.uploadGallery);
router.post('/:id/preview', authenticate, requireAdmin, uploadPdf, booksController.uploadPreview);
router.patch(
  '/:id/preview',
  authenticate,
  requireAdmin,
  validate({ body: previewConfigSchema }),
  booksController.configurePreview
);
router.post('/:id/digital-pdf', authenticate, requireAdmin, uploadPdf, booksController.uploadDigitalPdf);

export default router;
