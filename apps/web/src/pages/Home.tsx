import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api';
import {
  categoryName,
  ErrorState,
  LoadingProducts,
  ProductGrid,
  ProductImage,
  SourceNotice,
} from '../components/Catalogue';
import { CategoryIcon, SparkIcon } from '../components/icons';

export function Home() {
  const products = useQuery({
    queryKey: ['products', 'featured'],
    queryFn: ({ signal }) => api.products({ featured: 'true' }, signal),
  });
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: ({ signal }) => api.categories(signal),
  });
  const hero = products.data?.products[0];
  return (
    <div className="container">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <SparkIcon /> THE CONSIDERED COLLECTION
          </span>
          <h1>
            Good things.
            <br />
            Great finds.
            <br />
            <em>Picked for you.</em>
          </h1>
          <p>
            Discover everyday favourites worth a closer look.
            <br className="desktop-break" /> A small collection, guided by real customer ratings.
          </p>
          <a href="#featured" className="button primary">
            Explore the collection
          </a>
          <div className="hero-caption">
            <span aria-hidden="true">✳</span> Less searching. More discovering.
          </div>
        </div>
        <div className="hero-art">
          <div className="hero-circle" />
          <span className="art-label">THE EVERYDAY EDIT</span>
          {hero && (
            <Link
              to={`/products/${hero.id}`}
              className="hero-product"
              aria-label={`Explore ${hero.name}`}
            >
              <ProductImage product={hero} eager />
            </Link>
          )}
          <div className="hero-stamp">
            GOOD
            <br />
            BY DESIGN<span>✧</span>
          </div>
          <div className="hero-product-caption">
            <span>
              Small discoveries.
              <br />
              Everyday possibilities.
            </span>
            <span>CURIO COLLECTION</span>
          </div>
        </div>
      </section>
      <div className="value-strip">
        <span>
          <SparkIcon /> Chosen with intention
        </span>
        <span>
          <span aria-hidden="true">☆</span> Guided by customer ratings
        </span>
        <span>
          <span aria-hidden="true">☏</span> A real team, ready to help
        </span>
      </div>
      <section className="collection-section" id="featured">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE SHORTLIST</p>
            <h2>A few favourites to start with.</h2>
            <p>Five considered finds. Your next favourite might be here.</p>
          </div>
          <span className="small-note">
            {products.data?.products.length ?? 5} thoughtfully selected finds
          </span>
        </div>
        {products.isPending ? (
          <LoadingProducts />
        ) : products.isError ? (
          <ErrorState retry={() => void products.refetch()} />
        ) : (
          <>
            <SourceNotice source={products.data.source} />
            <ProductGrid products={products.data.products} />
          </>
        )}
      </section>
      <section className="collection-section categories-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">FOLLOW YOUR CURIOSITY</p>
            <h2>Find your kind of good.</h2>
          </div>
        </div>
        <div className="category-grid">
          {(categories.data?.categories ?? []).map((category, index) => (
            <Link
              key={category}
              to={`/category/${encodeURIComponent(category)}`}
              className={`category-tile category-${index}`}
            >
              <CategoryIcon category={category} />
              <div>
                <h3>{categoryName(category)}</h3>
                <span>Explore the collection</span>
              </div>
              <span className="category-plus" aria-hidden="true">
                +
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="enquiry-banner">
        <SparkIcon />
        <div>
          <h2>Found something you love?</h2>
          <p>Have a question? Open a product and send us an enquiry. We’re here to help.</p>
        </div>
        <a className="button secondary" href="#featured">
          Find your next favourite
        </a>
      </section>
    </div>
  );
}
