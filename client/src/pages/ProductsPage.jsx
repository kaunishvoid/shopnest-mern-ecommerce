import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageSearch, Search } from 'lucide-react';
import { PRODUCT_CATEGORIES } from '../../../shared/constants.js';
import { EmptyState } from '../components/EmptyState.jsx';
import { Pagination } from '../components/Pagination.jsx';
import { ProductCard } from '../components/ProductCard.jsx';
import { apiRequest } from '../services/api.js';
import './ProductsPage.css';

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get('category') || 'All';
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'newest';
  const inStock = searchParams.get('inStock') === 'true';
  const page = Number(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(search);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (category && category !== 'All') params.set('category', category);
        if (sort) params.set('sort', sort);
        if (inStock) params.set('inStock', 'true');
        params.set('page', String(page));
        params.set('limit', '8');

        const res = await apiRequest(`/products?${params.toString()}`);
        if (active) {
          setProducts(res.data.products || []);
          setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadCatalog();
    return () => {
      active = false;
    };
  }, [category, search, sort, inStock, page]);

  function updateQuery(nextValues) {
    const next = new URLSearchParams(searchParams);
    Object.entries(nextValues).forEach(([key, val]) => {
      if (val === '' || val === null || val === undefined || val === false || val === 'All') {
        next.delete(key);
      } else {
        next.set(key, String(val));
      }
    });
    if (!('page' in nextValues)) {
      next.delete('page');
    }
    setSearchParams(next);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    updateQuery({ search: searchInput.trim() });
  }

  function resetAll() {
    setSearchInput('');
    setSearchParams({});
  }

  return (
    <div className="container">
      <div className="catalog-header">
        <h1 className="section-title">Shop Catalog</h1>
        <p className="section-subtitle">
          {loading ? 'Loading collection...' : `${pagination.total} curated item${pagination.total === 1 ? '' : 's'} available`}
        </p>
      </div>

      <div className="filter-toolbar">
        <div className="category-pills" role="group" aria-label="Filter by category">
          {['All', ...PRODUCT_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              className={`pill-btn ${category === cat ? 'active' : ''}`}
              onClick={() => updateQuery({ category: cat })}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="toolbar-controls">
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.4rem' }}>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: '0.7rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)'
                }}
              />
              <input
                type="search"
                className="form-input"
                style={{ paddingLeft: '2.1rem', width: '210px' }}
                placeholder="Search products..."
                aria-label="Search catalog"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-secondary btn-sm">
              Search
            </button>
          </form>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.86rem' }}>
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => updateQuery({ inStock: e.target.checked })}
            />
            In stock only
          </label>

          <label htmlFor="catalog-sort" className="sr-only">
            Sort products
          </label>
          <select
            id="catalog-sort"
            className="form-select"
            style={{ width: 'auto' }}
            value={sort}
            onChange={(e) => updateQuery({ sort: e.target.value })}
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="product-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: '330px' }} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={<PackageSearch size={24} />}
          title="No matching products found"
          description="Try clearing your search term or switching categories to explore our full catalog."
          action={
            <button type="button" className="btn btn-primary" onClick={resetAll}>
              Reset filters
            </button>
          }
        />
      ) : (
        <>
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(nextPage) => updateQuery({ page: nextPage })}
          />
        </>
      )}
    </div>
  );
}
