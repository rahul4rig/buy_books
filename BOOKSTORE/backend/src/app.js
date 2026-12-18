import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';

import { env, isSupabaseConfigured, isRazorpayConfigured, getMissingConfig } from './config/env.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

import authRoutes from './modules/auth/auth.routes.js';
import categoriesRoutes from './modules/categories/categories.routes.js';
import booksRoutes from './modules/books/books.routes.js';
import inventoryRoutes from './modules/inventory/inventory.routes.js';
import cartRoutes from './modules/cart/cart.routes.js';
import wishlistRoutes from './modules/wishlist/wishlist.routes.js';
import couponsRoutes from './modules/coupons/coupons.routes.js';
import ordersRoutes from './modules/orders/orders.routes.js';
import paymentsRoutes from './modules/payments/payments.routes.js';
import shipmentsRoutes from './modules/shipments/shipments.routes.js';
import digitalBooksRoutes from './modules/digitalBooks/digitalBooks.routes.js';
import reviewsRoutes from './modules/reviews/reviews.routes.js';
import customersRoutes from './modules/customers/customers.routes.js';
import analyticsRoutes from './modules/analytics/analytics.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import newsletterRoutes from './modules/newsletter/newsletter.routes.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (
        env.ALLOWED_ORIGINS.includes(normalized) ||
        /^https:\/\/buybooks-frontend[a-z0-9-]*\.vercel\.app$/i.test(normalized)
      ) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);

if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// Note: /api/payments/webhook uses express.raw() inside paymentsRoutes
app.use((req, res, next) => {
  if (req.originalUrl === '/api/payments/webhook') {
    return next();
  }
  return express.json({ limit: '2mb' })(req, res, next);
});

app.get('/', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'bookstore-backend',
    health: '/api/health',
  });
});

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'bookstore-backend',
    supabaseConfigured: isSupabaseConfigured(),
    razorpayConfigured: isRazorpayConfigured(),
    missingConfig: getMissingConfig(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/books', booksRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/coupons', couponsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/shipments', shipmentsRoutes);
app.use('/api/digital-books', digitalBooksRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/newsletter', newsletterRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
