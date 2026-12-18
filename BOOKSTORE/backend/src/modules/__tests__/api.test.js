import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../app.js';
import { computeEffectiveUnitPrice, computeCartTotals } from '../../utils/pricing.js';

describe('Backend Pricing & API Integration', () => {
  it('computes discounted physical and digital unit prices accurately', () => {
    const book = { price: 500, discount_percent: 20, digital_price: 250 };
    const physical = computeEffectiveUnitPrice(book, 'physical');
    const digital = computeEffectiveUnitPrice(book, 'digital');

    expect(physical.finalPrice).toBe(400);
    expect(digital.finalPrice).toBe(200);
  });

  it('computes cart totals with coupon and free shipping threshold', () => {
    const items = [
      {
        format: 'physical',
        quantity: 1,
        book: { price: 500, discount_percent: 10, digital_price: null },
      },
    ];
    const coupon = {
      discount_type: 'percentage',
      discount_value: 10,
      min_order_amount: 100,
      max_discount_amount: 100,
    };
    const settings = { shipping_flat_rate: 49, free_shipping_threshold: 499 };

    const totals = computeCartTotals(items, settings, coupon);
    expect(totals.subtotal).toBe(450);
    expect(totals.couponDiscount).toBe(45);
    expect(totals.shippingAmount).toBe(49);
    expect(totals.totalAmount).toBe(454);
  });

  it('waives shipping for digital-only carts', () => {
    const items = [
      {
        format: 'digital',
        quantity: 1,
        book: { price: 300, discount_percent: 0, digital_price: 199 },
      },
    ];
    const totals = computeCartTotals(items, { shipping_flat_rate: 49, free_shipping_threshold: 499 });
    expect(totals.shippingAmount).toBe(0);
    expect(totals.totalAmount).toBe(199);
  });

  it('returns 200 on GET /api/health with configuration status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('bookstore-backend');
  });

  it('blocks unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/cart');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('validates login request body with Zod', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'not-an-email', password: '' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
  });
});
