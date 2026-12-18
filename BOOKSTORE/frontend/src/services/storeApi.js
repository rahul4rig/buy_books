import { api } from './api.js';

export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data.data),
  adminLogin: (payload) => api.post('/auth/admin/login', payload).then((r) => r.data.data),
  logout: () => api.post('/auth/logout').then((r) => r.data.data),
  me: () => api.get('/auth/me').then((r) => r.data.data),
  updateProfile: (payload) => api.patch('/auth/me', payload).then((r) => r.data.data),
  forgotPassword: (payload) => api.post('/auth/forgot-password', payload).then((r) => r.data.data),
};

export const categoriesApi = {
  list: () => api.get('/categories').then((r) => r.data.data),
};

export const booksApi = {
  list: (params) => api.get('/books', { params }).then((r) => r.data),
  featured: () => api.get('/books/featured').then((r) => r.data.data),
  bestsellers: () => api.get('/books/bestsellers').then((r) => r.data.data),
  trending: () => api.get('/books/trending').then((r) => r.data.data),
  newArrivals: () => api.get('/books/new-arrivals').then((r) => r.data.data),
  discounted: () => api.get('/books/discounted').then((r) => r.data.data),
  recommended: () => api.get('/books/recommended').then((r) => r.data.data),
  filters: () => api.get('/books/filters').then((r) => r.data.data),
  getOne: (idOrSlug) => api.get(`/books/${idOrSlug}`).then((r) => r.data.data),
  related: (id) => api.get(`/books/${id}/related`).then((r) => r.data.data),
};

export const cartApi = {
  get: () => api.get('/cart').then((r) => r.data.data),
  addItem: (payload) => api.post('/cart/items', payload).then((r) => r.data.data),
  updateItem: (itemId, quantity) =>
    api.patch(`/cart/items/${itemId}`, { quantity }).then((r) => r.data.data),
  removeItem: (itemId) => api.delete(`/cart/items/${itemId}`).then((r) => r.data.data),
  clear: () => api.delete('/cart').then((r) => r.data.data),
};

export const wishlistApi = {
  list: () => api.get('/wishlist').then((r) => r.data.data),
  add: (book_id) => api.post('/wishlist', { book_id }).then((r) => r.data.data),
  remove: (bookId) => api.delete(`/wishlist/${bookId}`).then((r) => r.data.data),
};

export const couponsApi = {
  validate: (code, subtotal) =>
    api.post('/coupons/validate', { code, subtotal }).then((r) => r.data.data),
};

export const ordersApi = {
  create: (payload) => api.post('/orders', payload).then((r) => r.data.data),
  myOrders: () => api.get('/orders/my').then((r) => r.data.data),
  getOne: (id) => api.get(`/orders/${id}`).then((r) => r.data.data),
  cancel: (id) => api.post(`/orders/${id}/cancel`).then((r) => r.data.data),
};

export const paymentsApi = {
  createOrder: (order_id, idempotencyKey) =>
    api
      .post(
        '/payments/create-order',
        { order_id },
        idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
      )
      .then((r) => r.data.data),
  verify: (payload) => api.post('/payments/verify', payload).then((r) => r.data.data),
};

export const shipmentsApi = {
  getByOrder: (orderId) => api.get(`/shipments/order/${orderId}`).then((r) => r.data.data),
};

export const digitalApi = {
  getPreview: (bookId) => api.get(`/digital-books/preview/${bookId}`).then((r) => r.data.data),
  getLibrary: () => api.get('/digital-books/library').then((r) => r.data.data),
  getSignedReadUrl: (bookId) => api.get(`/digital-books/read/${bookId}`).then((r) => r.data.data),
};

export const reviewsApi = {
  highlights: () => api.get('/reviews/highlights').then((r) => r.data.data),
  getByBook: (bookId) => api.get(`/reviews/book/${bookId}`).then((r) => r.data.data),
  submit: (payload) => api.post('/reviews', payload).then((r) => r.data.data),
  remove: (id) => api.delete(`/reviews/${id}`).then((r) => r.data.data),
};

export const newsletterApi = {
  subscribe: (email) => api.post('/newsletter/subscribe', { email }).then((r) => r.data.data),
};

export const settingsApi = {
  get: () => api.get('/admin/settings').then((r) => r.data.data),
};

export const customersApi = {
  listAddresses: () => api.get('/customers/addresses').then((r) => r.data.data),
  createAddress: (payload) => api.post('/customers/addresses', payload).then((r) => r.data.data),
  updateAddress: (id, payload) =>
    api.patch(`/customers/addresses/${id}`, payload).then((r) => r.data.data),
  deleteAddress: (id) => api.delete(`/customers/addresses/${id}`).then((r) => r.data.data),
};
