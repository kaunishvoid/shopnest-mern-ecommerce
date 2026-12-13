import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sparkles, Truck, RefreshCw } from 'lucide-react';
import { PRODUCT_CATEGORIES } from '../../../shared/constants.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { apiRequest } from '../services/api.js';
import './HomePage.css';

const CATEGORY_BLURBS = {
  Workspace: 'Desk shelves, tactile keyboards & lighting',
  'Audio & Tech': 'ANC headphones, speakers & MagSafe docks',
  'Home & Living': 'Wheel-thrown ceramics & organic flax textiles',
  'Kitchen & Coffee': 'Precision pour-over kettles & ceramic mugs',
  'Everyday Carry': 'Weatherproof commuter packs & leather folios'
};

export function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadFeatured() {
      try {
        const res = await apiRequest('/products?featured=true&limit=8');
        if (active) setFeatured(res.data.products || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="container">
      <section className="hero-section">
        <div className="hero-card">
          <div>
            <span className="hero-eyebrow">
              <Sparkles size={14} />
              Curated Collection
            </span>
            <h1 className="hero-title">Thoughtful objects for modern living.</h1>
            <p className="hero-copy">
              Discover tactile workspace essentials, warm studio acoustics, and heirloom homeware crafted to outlast seasonal trends.
            </p>
            <div className="hero-actions">
              <Link to="/products" className="btn btn-primary btn-lg">
                Shop the Catalog
                <ArrowRight size={18} />
              </Link>
              <Link to="/products?category=Workspace" className="btn btn-secondary btn-lg">
                Explore Workspace
              </Link>
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="hero-visual-tile">
              <img src="/images/products/walnut-desk-shelf.svg" alt="" />
            </div>
            <div className="hero-visual-tile">
              <img src="/images/products/forma-kettle.svg" alt="" />
            </div>
            <div className="hero-visual-tile">
              <img src="/images/products/vespera-headphones.svg" alt="" />
            </div>
            <div className="hero-visual-tile">
              <img src="/images/products/sora-vases.svg" alt="" />
            </div>
          </div>
        </div>
      </section>

      <section className="trust-strip" aria-label="Store highlights">
        <div className="trust-item">
          <div className="trust-icon">
            <Truck size={19} />
          </div>
          <div>
            <strong>Free Express Delivery</strong>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Complimentary shipping on orders above ₹1,999
            </div>
          </div>
        </div>
        <div className="trust-item">
          <div className="trust-icon">
            <ShieldCheck size={19} />
          </div>
          <div>
            <strong>Verified Checkout</strong>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Server-verified Razorpay payments & HMAC protection
            </div>
          </div>
        </div>
        <div className="trust-item">
          <div className="trust-icon">
            <RefreshCw size={19} />
          </div>
          <div>
            <strong>30-Day Easy Returns</strong>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Transparent order tracking from payment to doorstep
            </div>
          </div>
        </div>
      </section>

      <section style={{ marginBottom: '3.5rem' }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">Browse by Category</h2>
            <p className="section-subtitle">Explore essentials tailored to each corner of your day.</p>
          </div>
          <Link to="/products" className="btn btn-ghost btn-sm">
            View all products <ArrowRight size={15} />
          </Link>
        </div>

        <div className="category-strip">
          {PRODUCT_CATEGORIES.map((category) => (
            <Link
              key={category}
              to={`/products?category=${encodeURIComponent(category)}`}
              className="category-card"
            >
              <strong style={{ fontSize: '0.98rem' }}>{category}</strong>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                {CATEGORY_BLURBS[category]}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="section-header">
          <div>
            <h2 className="section-title">Featured Pieces</h2>
            <p className="section-subtitle">Customer favorites across workspace, audio, and living.</p>
          </div>
          <Link to="/products" className="btn btn-secondary btn-sm">
            Shop Full Catalog
          </Link>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="product-grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton" style={{ height: '330px' }} />
            ))}
          </div>
        ) : (
          <div className="product-grid">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
