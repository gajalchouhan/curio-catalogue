import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../api';
import { categoryName, ErrorState, money, ProductImage } from '../components/Catalogue';
import { EnquiryForm } from '../components/EnquiryForm';

export function ProductPage() {
  const { id = '' } = useParams();
  const query = useQuery({
    queryKey: ['product', id],
    queryFn: ({ signal }) => api.product(id, signal),
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 1,
  });
  if (query.isPending)
    return (
      <div className="container loading-detail" role="status">
        Finding your good thing…
      </div>
    );
  if (query.isError)
    return (
      <div className="container browse-page">
        <ErrorState
          message={
            query.error instanceof ApiError && query.error.status === 404
              ? 'We couldn’t find that product.'
              : undefined
          }
          retry={() => void query.refetch()}
        />
        <Link to="/">Back to the collection</Link>
      </div>
    );
  const product = query.data;
  return (
    <div className="container product-page" key={product.id}>
      <div className="breadcrumb">
        <Link to="/">Home</Link> /{' '}
        <Link to={`/category/${encodeURIComponent(product.category)}`}>
          {categoryName(product.category)}
        </Link>{' '}
        / Product details
      </div>
      <div className="product-detail">
        <div className="detail-image">
          <ProductImage key={product.id} product={product} eager />
        </div>
        <div className="detail-copy">
          <p className="eyebrow">{categoryName(product.category)}</p>
          <h1>{product.name}</h1>
          <p className="detail-rating">
            <span aria-hidden="true">★</span> {product.rating.toFixed(1)} out of 5{' '}
            <span>· {product.reviewCount} customer reviews</span>
          </p>
          <p className="detail-price">{money(product.price)}</p>
          <div className="detail-description">
            <h2>The details</h2>
            <p>{product.description}</p>
          </div>
          <a className="button primary" href="#enquiry">
            Enquire about this product
          </a>
          <p className="privacy-note">Questions welcome. No commitment required.</p>
        </div>
      </div>
      <section id="enquiry" className="enquiry-section">
        <div>
          <p className="eyebrow">A PERSONAL TOUCH</p>
          <h2>
            Good finds.
            <br />
            <em>Helpful humans.</em>
          </h2>
          <p>
            Looking for a little more information?
            <br />
            Tell us what’s on your mind.
          </p>
          <div className="enquiry-product">
            <ProductImage product={product} />
            <div>
              <span>Your enquiry is about</span>
              <h3>{product.name}</h3>
            </div>
          </div>
        </div>
        <EnquiryForm product={product} />
      </section>
    </div>
  );
}
