import { useQuery } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import {
  categoryName,
  ErrorState,
  LoadingProducts,
  ProductGrid,
  SourceNotice,
} from '../components/Catalogue';

export function Browse({ search = false }: { search?: boolean }) {
  const { category = '' } = useParams();
  const [params] = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  const query = useQuery({
    queryKey: ['products', search ? 'search' : 'category', search ? q : category],
    queryFn: ({ signal }) => api.products(search ? { q } : { category }, signal),
  });
  const products = query.data?.products ?? [];
  const top = products.slice(0, 3);
  const additional = products.slice(3);
  return (
    <div className="container browse-page">
      <Link to="/" className="breadcrumb">
        Home / {search ? 'Search' : 'Collections'}
      </Link>
      <header className="browse-header">
        <p className="eyebrow">{search ? 'FIND SOMETHING GOOD' : 'THE CURIO COLLECTION'}</p>
        <h1>
          {search ? (q ? `Results for “${q}”` : 'Search the catalogue') : categoryName(category)}
        </h1>
        <p>
          {search
            ? 'Matches from product names, descriptions and categories.'
            : 'Discover the highest-rated finds first, then explore the rest.'}
        </p>
      </header>
      {query.isPending ? (
        <LoadingProducts />
      ) : query.isError ? (
        <ErrorState retry={() => void query.refetch()} />
      ) : (
        <>
          <SourceNotice source={query.data.source} />
          <p className="results-count">
            {products.length} {products.length === 1 ? 'product' : 'products'}
            {products.length ? ' · Highest rated first' : ''}
          </p>
          {products.length === 0 ? (
            <div className="empty-state">
              <h2>{search ? 'No finds this time.' : 'This collection is empty.'}</h2>
              <p>
                {search
                  ? 'Try another product name, material or category.'
                  : 'Explore another collection to find something you love.'}
              </p>
              <Link className="button primary" to="/">
                Explore the collection
              </Link>
            </div>
          ) : search ? (
            <ProductGrid products={products} />
          ) : (
            <>
              <div className="section-heading">
                <h2>Top rated in this collection</h2>
              </div>
              <ProductGrid products={top} />
              {additional.length > 0 && (
                <section className="collection-section">
                  <div className="section-heading">
                    <h2>More to discover</h2>
                  </div>
                  <ProductGrid products={additional} />
                </section>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
