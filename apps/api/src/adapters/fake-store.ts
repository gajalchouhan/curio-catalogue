import { z } from 'zod';
import type { Product } from '@curio/contracts';
import type { Catalogue, ProductSource } from '../domain/catalogue.js';
import fixture from '../fixtures/products.json';

const upstreamSchema = z
  .array(
    z.object({
      id: z.number().int().positive(),
      title: z.string().min(1),
      price: z.number().nonnegative(),
      description: z.string(),
      category: z.string().min(1),
      image: z.url().refine((value) => {
        const u = new URL(value);
        return (
          u.origin === 'https://fakestoreapi.com' && /^\/img\/[a-zA-Z0-9_.+-]+$/.test(u.pathname)
        );
      }, 'Untrusted product image'),
      rating: z.object({ rate: z.number().min(0).max(5), count: z.number().int().nonnegative() }),
    }),
  )
  .min(1);

export function mapProducts(payload: unknown): Product[] {
  const products = upstreamSchema.parse(payload).map((p) => ({
    id: p.id,
    name: p.title,
    price: p.price,
    currency: 'USD' as const,
    description: p.description,
    category: p.category,
    imageUrl: `/api/images/${encodeURIComponent(new URL(p.image).pathname.split('/').pop()!)}`,
    rating: p.rating.rate,
    reviewCount: p.rating.count,
  }));
  if (new Set(products.map((p) => p.id)).size !== products.length)
    throw new Error('Duplicate upstream product IDs');
  return products;
}

export class FakeStoreSource implements ProductSource {
  private cache?: { products: Product[]; fetchedAt: number };
  private pending?: Promise<Catalogue>;
  private fallback?: { result: Catalogue; retryAt: number };
  constructor(
    private options: {
      ttlMs?: number;
      fixtureOnly?: boolean;
      fetcher?: typeof fetch;
      now?: () => number;
      onFallback?: (error: unknown) => void;
    } = {},
  ) {}

  async list(): Promise<Catalogue> {
    if (this.options.fixtureOnly) return { products: mapProducts(fixture), source: 'fixture' };
    const now = this.options.now ?? Date.now;
    if (this.cache && now() - this.cache.fetchedAt < (this.options.ttlMs ?? 300_000)) {
      return { products: this.cache.products, source: 'live' };
    }
    if (this.fallback && now() < this.fallback.retryAt) return this.fallback.result;
    // Coalesce concurrent cold requests so a slow upstream cannot cause a stampede.
    if (!this.pending)
      this.pending = this.refresh().finally(() => {
        this.pending = undefined;
      });
    return this.pending;
  }

  private async refresh(): Promise<Catalogue> {
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await (this.options.fetcher ?? fetch)(
          'https://fakestoreapi.com/products',
          {
            signal: AbortSignal.timeout(2500),
            redirect: 'error',
          },
        );
        if (!response.ok) throw new Error(`Catalogue upstream returned ${response.status}`);
        const products = mapProducts(await response.json());
        this.fallback = undefined;
        this.cache = { products, fetchedAt: (this.options.now ?? Date.now)() };
        return { products, source: 'live' };
      } catch (error) {
        lastError = error;
      }
    }
    this.options.onFallback?.(lastError);
    // Cache fallback briefly too: every request must not wait for a failed upstream.
    const products = this.cache?.products ?? mapProducts(fixture);
    const source = this.cache ? ('stale' as const) : ('fixture' as const);
    const result = { products, source };
    this.fallback = { result, retryAt: (this.options.now ?? Date.now)() + 30_000 };
    return result;
  }
}
