import { requireSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';
import { STORAGE_BUCKETS } from '../../constants/index.js';

const toSlug = (text) =>
  `${text}`
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const PUBLIC_BOOK_SELECT = `
  id, title, slug, author, description, publisher, isbn, language,
  publication_date, pages_count, format, category_id, cover_url,
  price, discount_percent, digital_price, is_featured, is_bestseller,
  is_trending, is_published, average_rating, ratings_count, sales_count,
  created_at, updated_at,
  category:categories(id, name, slug),
  inventory(stock_quantity, reserved_quantity, low_stock_threshold, sku),
  book_images(id, image_url, alt_text, sort_order),
  book_previews(id, preview_pdf_url, sample_start_page, sample_end_page, total_sample_pages, is_enabled)
`;

function sanitizeBook(book, isAdmin = false) {
  if (!book) return null;
  const inv = Array.isArray(book.inventory) ? book.inventory[0] : book.inventory;
  const preview = Array.isArray(book.book_previews) ? book.book_previews[0] : book.book_previews;
  const availableStock = inv ? Math.max(0, (inv.stock_quantity || 0) - (inv.reserved_quantity || 0)) : 0;

  const base = {
    id: book.id,
    title: book.title,
    slug: book.slug,
    author: book.author,
    description: book.description,
    publisher: book.publisher,
    isbn: book.isbn,
    language: book.language,
    publication_date: book.publication_date,
    pages_count: book.pages_count,
    format: book.format,
    category_id: book.category_id,
    category: book.category || null,
    cover_url: book.cover_url,
    price: Number(book.price),
    discount_percent: Number(book.discount_percent || 0),
    digital_price: book.digital_price !== null && book.digital_price !== undefined ? Number(book.digital_price) : null,
    is_featured: book.is_featured,
    is_bestseller: book.is_bestseller,
    is_trending: book.is_trending,
    is_published: book.is_published,
    average_rating: Number(book.average_rating || 0),
    ratings_count: book.ratings_count || 0,
    sales_count: book.sales_count || 0,
    stock_quantity: inv?.stock_quantity ?? 0,
    available_stock: availableStock,
    low_stock_threshold: inv?.low_stock_threshold ?? 5,
    sku: inv?.sku ?? null,
    images: (book.book_images || []).sort((a, b) => a.sort_order - b.sort_order),
    preview: preview && (preview.is_enabled || isAdmin) ? preview : null,
    created_at: book.created_at,
    updated_at: book.updated_at,
  };

  if (isAdmin) {
    base.has_digital_file = Boolean(book.digital_file_path);
    base.digital_file_path = book.digital_file_path || null;
  }

  return base;
}

export async function listBooks(filters, { isAdmin = false } = {}) {
  const supabase = requireSupabaseAdmin();
  const {
    q,
    category,
    language,
    format,
    minPrice,
    maxPrice,
    featured,
    bestseller,
    trending,
    discounted,
    sort = 'latest',
    page = 1,
    limit = 12,
    includeUnpublished,
  } = filters;

  const selectFields = isAdmin ? `${PUBLIC_BOOK_SELECT}, digital_file_path` : PUBLIC_BOOK_SELECT;
  let query = supabase.from('books').select(selectFields, { count: 'exact' });

  if (!(isAdmin && includeUnpublished === 'true')) {
    query = query.eq('is_published', true);
  }

  if (q) {
    const clean = q.replace(/[%_,]/g, '');
    query = query.or(`title.ilike.%${clean}%,author.ilike.%${clean}%,isbn.ilike.%${clean}%`);
  }

  if (category) {
    const isUuid = /^[0-9a-f-]{36}$/i.test(category);
    if (isUuid) {
      query = query.eq('category_id', category);
    } else {
      const { data: catRow } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', category)
        .maybeSingle();
      if (catRow) {
        query = query.eq('category_id', catRow.id);
      } else {
        return { items: [], total: 0, page, limit };
      }
    }
  }

  if (language) query = query.ilike('language', language);
  if (format) {
    if (format === 'physical' || format === 'digital') {
      query = query.in('format', [format, 'both']);
    } else {
      query = query.eq('format', format);
    }
  }
  if (minPrice !== undefined) query = query.gte('price', minPrice);
  if (maxPrice !== undefined) query = query.lte('price', maxPrice);
  if (featured === 'true') query = query.eq('is_featured', true);
  if (bestseller === 'true') query = query.eq('is_bestseller', true);
  if (trending === 'true') query = query.eq('is_trending', true);
  if (discounted === 'true') query = query.gt('discount_percent', 0);

  switch (sort) {
    case 'price_asc':
      query = query.order('price', { ascending: true });
      break;
    case 'price_desc':
      query = query.order('price', { ascending: false });
      break;
    case 'popular':
      query = query.order('sales_count', { ascending: false }).order('created_at', { ascending: false });
      break;
    case 'rating':
      query = query.order('average_rating', { ascending: false });
      break;
    case 'latest':
    default:
      query = query.order('created_at', { ascending: false });
      break;
  }

  const from = (page - 1) * limit;
  const to = from + limit - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;
  if (error) throw new AppError(error.message, 500, 'BOOKS_FETCH_FAILED');

  return {
    items: (data || []).map((b) => sanitizeBook(b, isAdmin)),
    total: count || 0,
    page,
    limit,
  };
}

export async function getBookByIdOrSlug(idOrSlug, { isAdmin = false } = {}) {
  const supabase = requireSupabaseAdmin();
  const isUuid = /^[0-9a-f-]{36}$/i.test(idOrSlug);
  const selectFields = isAdmin ? `${PUBLIC_BOOK_SELECT}, digital_file_path` : PUBLIC_BOOK_SELECT;

  let query = supabase.from('books').select(selectFields);
  query = isUuid ? query.eq('id', idOrSlug) : query.eq('slug', idOrSlug);
  if (!isAdmin) {
    query = query.eq('is_published', true);
  }

  const { data, error } = await query.maybeSingle();
  if (error) throw new AppError(error.message, 500, 'BOOK_FETCH_FAILED');
  if (!data) throw new AppError('Book not found.', 404, 'BOOK_NOT_FOUND');

  return sanitizeBook(data, isAdmin);
}

export async function getRelatedBooks(bookId, limit = 8) {
  const supabase = requireSupabaseAdmin();
  const { data: current } = await supabase
    .from('books')
    .select('id, category_id, author')
    .eq('id', bookId)
    .maybeSingle();

  if (!current) return [];

  let sameCategory = [];
  if (current.category_id) {
    const { data, error } = await supabase
      .from('books')
      .select(PUBLIC_BOOK_SELECT)
      .eq('is_published', true)
      .neq('id', bookId)
      .eq('category_id', current.category_id)
      .order('sales_count', { ascending: false })
      .limit(limit);
    if (error) throw new AppError(error.message, 500, 'RELATED_BOOKS_FAILED');
    sameCategory = data || [];
  }

  if (sameCategory.length >= limit) {
    return sameCategory.map((b) => sanitizeBook(b, false));
  }

  const seenIds = new Set([bookId, ...sameCategory.map((b) => b.id)]);
  const { data: fallback, error: fbError } = await supabase
    .from('books')
    .select(PUBLIC_BOOK_SELECT)
    .eq('is_published', true)
    .neq('id', bookId)
    .order('sales_count', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (fbError) throw new AppError(fbError.message, 500, 'RELATED_BOOKS_FAILED');

  const combined = [
    ...sameCategory,
    ...(fallback || []).filter((b) => !seenIds.has(b.id)),
  ].slice(0, limit);

  return combined.map((b) => sanitizeBook(b, false));
}

export async function getAvailableFilters() {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase
    .from('books')
    .select('language, author')
    .eq('is_published', true);

  if (error) throw new AppError(error.message, 500, 'FILTERS_FETCH_FAILED');

  const languages = Array.from(
    new Set((data || []).map((row) => row.language).filter(Boolean))
  ).sort();
  const authors = Array.from(
    new Set((data || []).map((row) => row.author).filter(Boolean))
  ).sort();

  return { languages, authors };
}

export async function createBook(payload) {
  const supabase = requireSupabaseAdmin();
  const { stock_quantity = 0, low_stock_threshold = 5, sku = null, ...bookFields } = payload;

  const baseSlug = bookFields.slug ? toSlug(bookFields.slug) : toSlug(bookFields.title);
  const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

  const { data: book, error } = await supabase
    .from('books')
    .insert({ ...bookFields, slug })
    .select('*')
    .single();

  if (error) throw new AppError(error.message, 400, 'BOOK_CREATE_FAILED');

  const { error: invError } = await supabase.from('inventory').insert({
    book_id: book.id,
    stock_quantity,
    low_stock_threshold,
    sku: sku || `BK-${book.id.slice(0, 8).toUpperCase()}`,
  });

  if (invError) {
    await supabase.from('books').delete().eq('id', book.id);
    throw new AppError(invError.message, 400, 'INVENTORY_CREATE_FAILED');
  }

  return getBookByIdOrSlug(book.id, { isAdmin: true });
}

export async function updateBook(id, payload) {
  const supabase = requireSupabaseAdmin();
  const { stock_quantity, low_stock_threshold, sku, ...bookFields } = payload;

  if (Object.keys(bookFields).length > 0) {
    const { error } = await supabase.from('books').update(bookFields).eq('id', id);
    if (error) throw new AppError(error.message, 400, 'BOOK_UPDATE_FAILED');
  }

  const invUpdates = {};
  if (stock_quantity !== undefined) invUpdates.stock_quantity = stock_quantity;
  if (low_stock_threshold !== undefined) invUpdates.low_stock_threshold = low_stock_threshold;
  if (sku !== undefined) invUpdates.sku = sku;

  if (Object.keys(invUpdates).length > 0) {
    const { error: invError } = await supabase
      .from('inventory')
      .upsert({ book_id: id, ...invUpdates }, { onConflict: 'book_id' });
    if (invError) throw new AppError(invError.message, 400, 'INVENTORY_UPDATE_FAILED');
  }

  return getBookByIdOrSlug(id, { isAdmin: true });
}

export async function deleteBook(id) {
  const supabase = requireSupabaseAdmin();
  const { error } = await supabase.from('books').delete().eq('id', id);
  if (error) throw new AppError(error.message, 400, 'BOOK_DELETE_FAILED');
  return { deleted: true };
}

async function uploadToBucket(bucket, path, file) {
  const supabase = requireSupabaseAdmin();
  const { error } = await supabase.storage.from(bucket).upload(path, file.buffer, {
    contentType: file.mimetype,
    upsert: true,
  });
  if (error) throw new AppError(error.message, 400, 'STORAGE_UPLOAD_FAILED');

  if (bucket === STORAGE_BUCKETS.DIGITAL_BOOKS) {
    return { path, publicUrl: null };
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

export async function uploadBookCover(bookId, file) {
  const ext = file.originalname.split('.').pop() || 'jpg';
  const filePath = `covers/${bookId}-${Date.now()}.${ext}`;
  const { publicUrl } = await uploadToBucket(STORAGE_BUCKETS.BOOK_COVERS, filePath, file);
  return updateBook(bookId, { cover_url: publicUrl });
}

export async function uploadBookGalleryImages(bookId, files) {
  const supabase = requireSupabaseAdmin();
  const inserted = [];
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const ext = file.originalname.split('.').pop() || 'jpg';
    const filePath = `gallery/${bookId}-${Date.now()}-${i}.${ext}`;
    const { publicUrl } = await uploadToBucket(STORAGE_BUCKETS.BOOK_COVERS, filePath, file);
    const { data, error } = await supabase
      .from('book_images')
      .insert({ book_id: bookId, image_url: publicUrl, sort_order: i })
      .select('*')
      .single();
    if (error) throw new AppError(error.message, 400, 'BOOK_IMAGE_SAVE_FAILED');
    inserted.push(data);
  }
  return inserted;
}

export async function uploadBookPreviewPdf(bookId, file, config = {}) {
  const supabase = requireSupabaseAdmin();
  const filePath = `previews/${bookId}-sample.pdf`;
  const { publicUrl } = await uploadToBucket(STORAGE_BUCKETS.BOOK_PREVIEW, filePath, file);

  const start = Number(config.sample_start_page || 1);
  const end = Number(config.sample_end_page || 10);
  const total = Math.max(1, end - start + 1);

  const { data, error } = await supabase
    .from('book_previews')
    .upsert(
      {
        book_id: bookId,
        preview_pdf_url: publicUrl,
        sample_start_page: start,
        sample_end_page: end,
        total_sample_pages: total,
        is_enabled: config.is_enabled !== undefined ? Boolean(config.is_enabled) : true,
      },
      { onConflict: 'book_id' }
    )
    .select('*')
    .single();

  if (error) throw new AppError(error.message, 400, 'PREVIEW_SAVE_FAILED');
  return data;
}

export async function updateBookPreviewConfig(bookId, config) {
  const supabase = requireSupabaseAdmin();
  const start = Number(config.sample_start_page || 1);
  const end = Number(config.sample_end_page || 10);
  const total = Math.max(1, end - start + 1);

  const { data, error } = await supabase
    .from('book_previews')
    .upsert(
      {
        book_id: bookId,
        ...(config.preview_pdf_url ? { preview_pdf_url: config.preview_pdf_url } : {}),
        sample_start_page: start,
        sample_end_page: end,
        total_sample_pages: total,
        is_enabled: config.is_enabled,
      },
      { onConflict: 'book_id' }
    )
    .select('*')
    .single();

  if (error) throw new AppError(error.message, 400, 'PREVIEW_CONFIG_FAILED');
  return data;
}

export async function uploadDigitalBookPdf(bookId, file) {
  const supabase = requireSupabaseAdmin();
  const filePath = `ebooks/${bookId}-${Date.now()}.pdf`;
  await uploadToBucket(STORAGE_BUCKETS.DIGITAL_BOOKS, filePath, file);

  const { error } = await supabase
    .from('books')
    .update({ digital_file_path: filePath })
    .eq('id', bookId);

  if (error) throw new AppError(error.message, 400, 'DIGITAL_FILE_SAVE_FAILED');
  return { bookId, uploaded: true };
}
