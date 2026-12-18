export const ROLES = {
  CUSTOMER: 'customer',
  ADMIN: 'admin',
};

export const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
};

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
};

export const BOOK_FORMATS = {
  PHYSICAL: 'physical',
  DIGITAL: 'digital',
  BOTH: 'both',
};

export const STORAGE_BUCKETS = {
  BOOK_COVERS: 'book-covers',
  BOOK_PREVIEW: 'book-preview',
  DIGITAL_BOOKS: 'digital-books',
  USER_AVATARS: 'user-avatars',
};
