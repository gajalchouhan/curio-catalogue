import { describe, expect, it, vi } from 'vitest';
import fixture from '../fixtures/products.json';
import { FakeStoreSource, mapProducts } from './fake-store.js';

const goodResponse = () =>
  new Response(JSON.stringify(fixture), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
describe('Fake Store adapter', () => {
  it('maps and validates upstream fields without exposing the upstream contract or remote image URL', () => {
    const product = mapProducts(fixture)[0];
    expect(product).toMatchObject({
      name: fixture[0].title,
      rating: fixture[0].rating.rate,
      currency: 'USD',
    });
    expect(product).not.toHaveProperty('title');
    expect(product.imageUrl).toMatch(/^\/api\/images\//);
    expect(() => mapProducts([{ ...fixture[0], rating: { rate: 6, count: 1 } }])).toThrow();
    expect(() =>
      mapProducts([{ ...fixture[0], image: 'https://evil.example/img/test.png' }]),
    ).toThrow();
    expect(() => mapProducts([fixture[0], fixture[0]])).toThrow();
    expect(() => mapProducts([])).toThrow();
  });
  it('caches and coalesces concurrent fetches; retries once and serves stale on failure', async () => {
    let now = 0;
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => goodResponse());
    const source = new FakeStoreSource({ fetcher, now: () => now, ttlMs: 100 });
    const [first, second] = await Promise.all([source.list(), source.list()]);
    expect(first).toEqual(second);
    expect(fetcher).toHaveBeenCalledTimes(1);
    await source.list();
    expect(fetcher).toHaveBeenCalledTimes(1);
    now = 101;
    fetcher.mockRejectedValue(new Error('offline'));
    expect((await source.list()).source).toBe('stale');
    expect(fetcher).toHaveBeenCalledTimes(3);
    await source.list();
    expect(fetcher).toHaveBeenCalledTimes(3);
    now += 30001;
    fetcher.mockImplementation(async () => goodResponse());
    expect((await source.list()).source).toBe('live');
  });
  it('uses a labelled fixture on cold failure and backs off before another retry', async () => {
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new Error('offline'));
    const source = new FakeStoreSource({ fetcher });
    const result = await source.list();
    expect(result.source).toBe('fixture');
    expect(result.products).toHaveLength(20);
    await source.list();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it('can run deterministically without network', async () => {
    const fetcher = vi.fn<typeof fetch>();
    expect((await new FakeStoreSource({ fetcher, fixtureOnly: true }).list()).source).toBe(
      'fixture',
    );
    expect(fetcher).not.toHaveBeenCalled();
  });
});
