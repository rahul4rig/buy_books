import { z } from 'zod';

export const listBooksQuerySchema = z.object({
  q: z.string().trim().optional(),
  category: z.string().trim().optional(),
  language: z.string().trim().optional(),
  format: z.enum(['physical', 'digital', 'both']).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  featured: z.enum(['true', 'false']).optional(),
  bestseller: z.enum(['true', 'false']).optional(),
  trending: z.enum(['true', 'false']).optional(),
  discounted: z.enum(['true', 'false']).optional(),
  sort: z.enum(['latest', 'price_asc', 'price_desc', 'popular', 'rating']).default('latest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  includeUnpublished: z.enum(['true', 'false']).optional(),
});

export const createBookSchema = z.object({
  title: z.string().min(1).max(250),
  slug: z.string().min(1).max(280).optional(),
  author: z.string().min(1).max(160),
  description: z.string().default(''),
  publisher: z.string().max(160).optional().nullable(),
  isbn: z.string().max(40).optional().nullable(),
  language: z.string().min(2).max(60).default('English'),
  publication_date: z.string().optional().nullable(),
  pages_count: z.coerce.number().int().positive().optional().nullable(),
  format: z.enum(['physical', 'digital', 'both']).default('physical'),
  category_id: z.string().uuid().optional().nullable(),
  cover_url: z.string().url().optional().nullable(),
  price: z.coerce.number().min(0),
  discount_percent: z.coerce.number().min(0).max(95).default(0),
  digital_price: z.coerce.number().min(0).optional().nullable(),
  is_featured: z.boolean().default(false),
  is_bestseller: z.boolean().default(false),
  is_trending: z.boolean().default(false),
  is_published: z.boolean().default(true),
  stock_quantity: z.coerce.number().int().min(0).default(0),
  low_stock_threshold: z.coerce.number().int().min(0).default(5),
  sku: z.string().max(80).optional().nullable(),
});

export const updateBookSchema = createBookSchema.partial();

export const previewConfigSchema = z.object({
  preview_pdf_url: z.string().url().optional(),
  sample_start_page: z.coerce.number().int().min(1).default(1),
  sample_end_page: z.coerce.number().int().min(1).default(10),
  is_enabled: z.boolean().default(true),
});
