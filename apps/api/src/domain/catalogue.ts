import type { Product } from '@curio/contracts';

export type Catalogue = { products: Product[]; source: 'live' | 'stale' | 'fixture' };
export interface ProductSource {
  list(): Promise<Catalogue>;
}

export function rankProducts(products: readonly Product[]): Product[] {
  return [...products].sort(
    (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount || a.id - b.id,
  );
}

export function searchProducts(products: readonly Product[], term: string): Product[] {
  const query = term.trim().toLocaleLowerCase('en-US');
  if (!query) return [];
  return products.filter((p) =>
    `${p.name} ${p.description} ${p.category}`.toLocaleLowerCase('en-US').includes(query),
  );
}

export function featuredProducts(products: readonly Product[], ids: readonly number[]): Product[] {
  const chosen = [...new Set(ids)]
    .flatMap((id) => products.find((p) => p.id === id) ?? [])
    .slice(0, 5);
  const remaining = rankProducts(products).filter((p) => !chosen.some((c) => c.id === p.id));
  return [...chosen, ...remaining].slice(0, 5);
}

export class CatalogueService {
  constructor(
    private source: ProductSource,
    private featuredIds: number[] = [],
  ) {}
  async list(
    options: { category?: string; query?: string; featured?: boolean } = {},
  ): Promise<Catalogue> {
    const result = await this.source.list();
    let products = result.products;
    if (options.category) products = products.filter((p) => p.category === options.category);
    if (options.query !== undefined) products = searchProducts(products, options.query);
    products = options.featured
      ? featuredProducts(products, this.featuredIds)
      : rankProducts(products);
    return { ...result, products };
  }
  async find(id: number) {
    return (await this.source.list()).products.find((p) => p.id === id);
  }
  async categories() {
    return [...new Set((await this.source.list()).products.map((p) => p.category))].sort();
  }
}
