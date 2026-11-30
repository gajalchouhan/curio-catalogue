import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '@curio/contracts';
import { CategoryIcon } from './icons';

export const categoryName = (name: string) =>
  name === 'jewelery' ? 'Jewellery' : name.charAt(0).toUpperCase() + name.slice(1);
export const money = (price: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price);
export function ProductImage({ product, eager = false }: { product: Product; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <div className="image-fallback">
      <CategoryIcon category={product.category} />
      <span>{categoryName(product.category)}</span>
    </div>
  ) : (
    <img
      src={product.imageUrl}
      alt={product.name}
      loading={eager ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
    />
  );
}
export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  return (
    <Link className="product-card" to={`/products/${product.id}`}>
      <div className="product-image">
        <ProductImage product={product} eager={index < 3} />
        {product.rating >= 4.5 && <span className="product-tag">Highly rated</span>}
        <span className="product-view">View product</span>
      </div>
      <div className="product-meta">
        <span>{categoryName(product.category)}</span>
        <span className="rating">
          <span aria-hidden="true">★</span> {product.rating.toFixed(1)}{' '}
          <span className="review-count">({product.reviewCount})</span>
        </span>
      </div>
      <h3>{product.name}</h3>
      <p className="product-price">{money(product.price)}</p>
    </Link>
  );
}
export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="product-grid">
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} index={index} />
      ))}
    </div>
  );
}
export function LoadingProducts() {
  return (
    <div className="product-grid" role="status" aria-label="Loading products">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="skeleton-card">
          <div />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}
export function ErrorState({
  retry,
  message = 'We couldn’t load the catalogue.',
}: {
  retry: () => void;
  message?: string;
}) {
  return (
    <div className="empty-state" role="alert">
      <h2>{message}</h2>
      <p>Please try again in a moment.</p>
      <button className="button primary" onClick={retry}>
        Try again
      </button>
    </div>
  );
}
export function SourceNotice({ source }: { source: string }) {
  return source === 'live' ? null : (
    <p className="source-notice" role="status">
      {source === 'fixture'
        ? 'You’re viewing our sample collection. Product details may differ from the live catalogue.'
        : 'Showing the last available catalogue while we reconnect.'}
    </p>
  );
}
