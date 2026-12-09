import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from './app.js';
import { mapProducts } from './adapters/fake-store.js';
import { formatEnquiry } from './adapters/smtp-email.js';
import fixture from './fixtures/products.json';
import type { Enquiry } from '@curio/contracts';
const products = mapProducts(fixture);
const enquiry: Enquiry = {
  productId: 1,
  name: 'Test Customer',
  email: 'customer@example.test',
  phone: '',
  message: 'Is this product available in blue?',
  website: '',
};
const apps: ReturnType<typeof buildApp>[] = [];
function setup(limit = 100) {
  const email = { send: vi.fn().mockResolvedValue(undefined) };
  const app = buildApp({
    source: { list: async () => ({ products, source: 'fixture' }) },
    email,
    enquiryLimit: limit,
  });
  apps.push(app);
  return { app, email };
}
afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

describe('catalogue API acceptance flows', () => {
  it('returns five featured products and a healthy status', async () => {
    const { app } = setup();
    expect((await app.inject('/health')).json()).toEqual({ status: 'ok' });
    const response = await app.inject('/api/products?featured=true');
    expect(response.statusCode).toBe(200);
    expect(response.json().products).toHaveLength(5);
    expect(response.json().source).toBe('fixture');
    expect((await app.inject('/api/categories')).json().categories).toHaveLength(4);
  });
  it('returns only category and search matches in ranked order', async () => {
    const { app } = setup();
    const category = (await app.inject('/api/products?category=electronics')).json().products;
    expect(category.length).toBeGreaterThan(3);
    expect(category.every((p: { category: string }) => p.category === 'electronics')).toBe(true);
    expect(category[0].rating).toBeGreaterThanOrEqual(category[1].rating);
    const matches = (await app.inject('/api/products?q=cotton')).json().products;
    expect(matches.length).toBeGreaterThan(0);
    expect(
      matches.every((p: { name: string; description: string; category: string }) =>
        `${p.name} ${p.description} ${p.category}`.toLowerCase().includes('cotton'),
      ),
    ).toBe(true);
    expect((await app.inject('/api/products?q=unlikely-search-xyz')).json().products).toEqual([]);
    expect((await app.inject('/api/products?q=')).json().products).toEqual([]);
  });
  it('loads product details and rejects invalid or missing IDs', async () => {
    const { app } = setup();
    expect((await app.inject('/api/products/1')).json().name).toBe(products[0].name);
    expect((await app.inject('/api/products/99999')).statusCode).toBe(404);
    expect((await app.inject('/api/products/nope')).statusCode).toBe(400);
    expect((await app.inject('/api/products?featured=maybe')).statusCode).toBe(400);
  });
  it('sends the selected product and validated details to the email port before confirming', async () => {
    const { app, email } = setup();
    const response = await app.inject({ method: 'POST', url: '/api/enquiries', payload: enquiry });
    expect(response.statusCode).toBe(202);
    expect(response.json().message).toContain('Thank you');
    expect(email.send).toHaveBeenCalledExactlyOnceWith(enquiry, products[0]);
    expect(formatEnquiry(enquiry, products[0])).toContain(enquiry.message);
    expect(formatEnquiry(enquiry, products[0])).toContain('customer@example.test');
  });
  it('does not send invalid, non-existent or honeypot enquiries', async () => {
    const { app, email } = setup();
    for (const payload of [
      { ...enquiry, email: 'invalid' },
      { ...enquiry, message: 'short' },
      { ...enquiry, productId: 999 },
    ]) {
      expect(
        (await app.inject({ method: 'POST', url: '/api/enquiries', payload })).statusCode,
      ).toBeGreaterThanOrEqual(400);
    }
    expect(
      (
        await app.inject({
          method: 'POST',
          url: '/api/enquiries',
          payload: { ...enquiry, website: 'spam.test' },
        })
      ).statusCode,
    ).toBe(202);
    expect(email.send).not.toHaveBeenCalled();
  });
  it('reports SMTP failure instead of falsely confirming delivery', async () => {
    const { app, email } = setup();
    email.send.mockRejectedValue(new Error('secret SMTP details'));
    const result = await app.inject({ method: 'POST', url: '/api/enquiries', payload: enquiry });
    expect(result.statusCode).toBe(503);
    expect(result.body).not.toContain('secret');
  });
  it('rate limits enquiries while leaving catalogue reads available', async () => {
    const { app, email } = setup(1);
    const request = { method: 'POST' as const, url: '/api/enquiries', payload: enquiry };
    expect((await app.inject(request)).statusCode).toBe(202);
    expect((await app.inject(request)).statusCode).toBe(429);
    expect(email.send).toHaveBeenCalledTimes(1);
    expect((await app.inject('/api/products')).statusCode).toBe(200);
  });
  it('does not allow an untrusted browser origin', async () => {
    const { app } = setup();
    const response = await app.inject({
      url: '/api/products',
      headers: { origin: 'https://untrusted.example' },
    });
    expect(response.headers['access-control-allow-origin']).not.toBe('https://untrusted.example');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });
});
