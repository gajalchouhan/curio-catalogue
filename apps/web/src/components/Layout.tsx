import { useEffect, useRef, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { categoryName } from './Catalogue';
import { SearchIcon, SparkIcon } from './icons';

export function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(location.pathname + location.search);
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: ({ signal }) => api.categories(signal),
  });
  useEffect(() => {
    const path = location.pathname + location.search;
    if (previousPath.current === path) return;
    previousPath.current = path;
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname, location.search]);
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = String(new FormData(event.currentTarget).get('q') ?? '').trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
  }
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="announcement">A little less scrolling. A little more finding.</div>
      <header className="site-header container">
        <Link to="/" className="logo" aria-label="Curio home">
          <SparkIcon />
          curio<span>®</span>
        </Link>
        <form className="search" role="search" onSubmit={search} key={params.get('q') ?? ''}>
          <SearchIcon />
          <input
            aria-label="Search products"
            name="q"
            type="search"
            maxLength={200}
            placeholder="Find your next good thing"
            defaultValue={params.get('q') ?? ''}
          />
          <button type="submit">Search</button>
        </form>
        <span className="header-note">
          <span aria-hidden="true">✧</span> Considered. Collected. Curio.
        </span>
      </header>
      <nav className="category-nav" aria-label="Product categories">
        <div className="container nav-inner">
          <NavLink to="/" end>
            Discover
          </NavLink>
          {(
            categories.data?.categories ?? [
              "men's clothing",
              "women's clothing",
              'jewelery',
              'electronics',
            ]
          ).map((c) => (
            <NavLink key={c} to={`/category/${encodeURIComponent(c)}`}>
              {categoryName(c)}
            </NavLink>
          ))}
          <span>Good finds, all in one place.</span>
        </div>
      </nav>
      <main id="main" ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <Link to="/" className="logo">
              <SparkIcon />
              curio<span>®</span>
            </Link>
            <p>Good things, thoughtfully chosen.</p>
          </div>
          <p>
            A small catalogue. A world of possibility.
            <br />
            <span>Prices in USD · Enquiries welcome</span>
          </p>
          <span>© {new Date().getFullYear()} Curio</span>
        </div>
      </footer>
    </>
  );
}
