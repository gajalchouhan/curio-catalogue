import { describe, expect, it } from 'vitest';
import { featuredProducts, rankProducts, searchProducts } from './catalogue.js';
import { mapProducts } from '../adapters/fake-store.js';
import fixture from '../fixtures/products.json';
const products = mapProducts(fixture);

describe('catalogue rules', () => {
  it('ranks by rating then review count then ID without changing the source', () => {
    const input = [
      { ...products[0], id: 3, rating: 4, reviewCount: 10 },
      { ...products[1], id: 2, rating: 5, reviewCount: 5 },
      { ...products[2], id: 1, rating: 4, reviewCount: 20 },
      { ...products[3], id: 4, rating: 4, reviewCount: 20 },
    ];
    expect(rankProducts(input).map((p) => p.id)).toEqual([2, 1, 4, 3]);
    expect(input.map((p) => p.id)).toEqual([3, 2, 1, 4]);
  });
  it('matches name, description and category case-insensitively with no unrelated results', () => {
    for (const term of ['  COTTON  ', 'electronics', 'laptop']) {
      const results = searchProducts(products, term);
      expect(results.length).toBeGreaterThan(0);
      expect(
        results.every((p) =>
          `${p.name} ${p.description} ${p.category}`
            .toLowerCase()
            .includes(term.trim().toLowerCase()),
        ),
      ).toBe(true);
    }
    expect(searchProducts(products, '   ')).toEqual([]);
    expect(searchProducts(products, 'no-such-product')).toEqual([]);
  });
  it('keeps curated order, deduplicates and fills missing featured selections to five', () => {
    const featured = featuredProducts(products, [1, 1, 9999, 2]);
    expect(featured.slice(0, 2).map((p) => p.id)).toEqual([1, 2]);
    expect(featured).toHaveLength(5);
    expect(new Set(featured.map((p) => p.id)).size).toBe(5);
    expect(featuredProducts(products, [])).toEqual(rankProducts(products).slice(0, 5));
  });
});
