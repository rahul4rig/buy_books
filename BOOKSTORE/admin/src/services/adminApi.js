import { api } from './api.js';

export const adminAuthApi = {
  login: (payload) => api.post('/auth/admin/login', payload).then((r) => r.data.data),
  logout: () => api.post('/auth/logout').then((r) => r.data.data),
  me: () => api.get('/auth/me').then((r) => r.data.data),
};

export const analyticsApi = {
  dashboard: () => api.get('/analytics/dashboard').then((r) => r.data.data),
};

export const productsApi = {
  list: (params) => api.get('/books', { params: { ...params, includeUnpublished: 'true', limit: 50 } }).then((r) => r.data),
  create: (payload) => api.post('/books', payload).then((r) => r.data.data),
  update: (id, payload) => api.patch(`/books/${id}`, payload).then((r) => r.data.data),
  remove: (id) => api.delete(`/books/${id}`).then((r) => r.data.data),
  uploadCover: (id, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post(`/books/${id}/cover`, fd).then((r) => r.data.data);
  },
  uploadGallery: (id, files) => {
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append('files', f));
    return api.post(`/books/${id}/images`, fd).then((r) => r.data.data);
  },
  uploadPreview: (id, file, config) => {
    const fd = new FormData();
    fd.append('file', file);
    if (config?.sample_start_page) fd.append('sample_start_page', config.sample_start_page);
    if (config?.sample_end_page) fd.append('sample_end_page', config.sample_end_page);
    return api.post(`/books/${id}/preview`, fd).then((r) => r.data.data);
  },
  configurePreview: (id, config) => api.patch(`/books/${id}/preview`, config).then((r) => r.data.data),
  uploadDigitalPdf: (id, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post(`/books/${id}/digital-pdf`, fd).then((r) => r.data.data);
  },
};

export const categoriesApi = {
  list: () => api.get('/categories', { params: { includeInactive: 'true' } }).then((r) => r.data.data),
  create: (payload) => api.post('/categories', payload).then((r) => r.data.data),
  update: (id, payload) => api.patch(`/categories/${id}`, payload).then((r) => r.data.data),
  remove: (id) => api.delete(`/categories/${id}`).then((r) => r.data.data),
};

export const inventoryApi = {
  list: (lowStockOnly = false) =>
    api.get('/inventory', { params: lowStockOnly ? { lowStock: 'true' } : {} }).then((r) => r.data.data),
  update: (bookId, payload) => api.patch(`/inventory/${bookId}`, payload).then((r) => r.data.data),
};

export const ordersApi = {
  list: (params) => api.get('/orders/admin/all', { params }).then((r) => r.data.data),
  getOne: (id) => api.get(`/orders/${id}`).then((r) => r.data.data),
  updateStatus: (id, status) => api.patch(`/orders/${id}/status`, { status }).then((r) => r.data.data),
  updateShipment: (orderId, payload) =>
    api.patch(`/shipments/order/${orderId}`, payload).then((r) => r.data.data),
};

export const customersApi = {
  list: () => api.get('/customers/admin/all').then((r) => r.data.data),
  toggleStatus: (id, is_active) =>
    api.patch(`/customers/admin/${id}/status`, { is_active }).then((r) => r.data.data),
  remove: (id) => api.delete(`/customers/admin/${id}`).then((r) => r.data.data),
};

export const paymentsApi = {
  list: () => api.get('/payments').then((r) => r.data.data),
  refund: (id, payload) => api.post(`/payments/${id}/refund`, payload).then((r) => r.data.data),
};

export const couponsApi = {
  list: () => api.get('/coupons').then((r) => r.data.data),
  create: (payload) => api.post('/coupons', payload).then((r) => r.data.data),
  update: (id, payload) => api.patch(`/coupons/${id}`, payload).then((r) => r.data.data),
  remove: (id) => api.delete(`/coupons/${id}`).then((r) => r.data.data),
};

export const digitalBooksApi = {
  list: () => api.get('/digital-books/admin/all').then((r) => r.data.data),
};

export const reviewsApi = {
  list: () => api.get('/reviews/admin/all').then((r) => r.data.data),
  moderate: (id, is_approved) =>
    api.patch(`/reviews/${id}/moderate`, { is_approved }).then((r) => r.data.data),
  remove: (id) => api.delete(`/reviews/${id}`).then((r) => r.data.data),
};

export const settingsApi = {
  get: () => api.get('/admin/settings').then((r) => r.data.data),
  update: (payload) => api.patch('/admin/settings', payload).then((r) => r.data.data),
};
