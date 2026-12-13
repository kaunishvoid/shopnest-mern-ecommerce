import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingBag, Star, CheckCircle2 } from 'lucide-react';
import { useToast } from '../components/useToast.js';
import { apiRequest, formatCurrency } from '../services/api.js';
import { addToCart } from '../store/cartSlice.js';
import './ProductDetailPage.css';

export function ProductDetailPage() {
  const { idOrSlug } = useParams();
  const [product, setProduct] = useState(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    async function loadProduct() {
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest(`/products/${idOrSlug}`);
        if (active) {
          setProduct(res.data.product);
          setSelectedImageIdx(0);
          setQuantity(1);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProduct();
    return () => {
      active = false;
    };
  }, [idOrSlug]);

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: '2rem' }}>
        <div className="detail-layout">
          <div className="skeleton" style={{ height: '420px' }} />
          <div className="skeleton" style={{ height: '320px' }} />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container" style={{ paddingTop: '2.5rem' }}>
        <div className="alert alert-error">{error || 'Product not found'}</div>
        <Link to="/products" className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to catalog
        </Link>
      </div>
    );
  }

  const images =
    product.images && product.images.length > 0
      ? product.images
      : [{ url: '/images/products/walnut-desk-shelf.svg', alt: product.name }];
  const activeImage = images[selectedImageIdx] || images[0];
  const outOfStock = product.stock <= 0;

  function handleAddToCart(redirectToCheckout = false) {
    if (outOfStock) return;
    dispatch(addToCart({ product, quantity }));
    if (redirectToCheckout) {
      navigate('/checkout');
    } else {
      showToast(`Added ${quantity} × ${product.name} to cart`);
    }
  }

  return (
    <div className="container" style={{ paddingTop: '1.5rem' }}>
      <nav aria-label="Breadcrumb" style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
        <Link to="/products">Products</Link> /{' '}
        <Link to={`/products?category=${encodeURIComponent(product.category)}`}>
          {product.category}
        </Link>{' '}
        / <span style={{ color: 'var(--text-primary)' }}>{product.name}</span>
      </nav>

      <div className="detail-layout">
        <div>
          <div className="gallery-main">
            <img src={activeImage.url} alt={activeImage.alt || product.name} />
          </div>
          {images.length > 1 && (
            <div className="gallery-thumbs">
              {images.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  className={`gallery-thumb ${idx === selectedImageIdx ? 'active' : ''}`}
                  onClick={() => setSelectedImageIdx(idx)}
                  aria-label={`View image ${idx + 1} of ${product.name}`}
                >
                  <img src={img.url} alt={img.alt || product.name} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <span className="badge badge-neutral" style={{ marginBottom: '0.75rem' }}>
            {product.category}
          </span>
          <h1 className="display-heading" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)' }}>
            {product.name}
          </h1>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              margin: '0.85rem 0 1.15rem',
              fontSize: '0.9rem'
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600 }}>
              <Star size={16} fill="#D97706" color="#D97706" />
              {Number(product.rating || 4.7).toFixed(1)}
            </span>
            <span style={{ color: 'var(--text-muted)' }}>
              ({product.reviewCount || 0} reviews)
            </span>
            {product.sku && <span style={{ color: 'var(--text-muted)' }}>SKU: {product.sku}</span>}
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', marginBottom: '1rem' }}>
            <span style={{ fontSize: '1.85rem', fontWeight: 700 }}>
              {formatCurrency(product.price)}
            </span>
            {product.compareAtPrice > product.price && (
              <span style={{ fontSize: '1.1rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                {formatCurrency(product.compareAtPrice)}
              </span>
            )}
          </div>

          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem', lineHeight: 1.65 }}>
            {product.description}
          </p>

          <div style={{ marginBottom: '1.25rem', fontSize: '0.9rem', fontWeight: 600 }}>
            {outOfStock ? (
              <span style={{ color: 'var(--danger)' }}>Currently out of stock</span>
            ) : (
              <span style={{ color: 'var(--success)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <CheckCircle2 size={16} />
                In stock ({product.stock} ready to ship)
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center' }}>
            <div className="qty-stepper" aria-label="Quantity selector">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={outOfStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus size={16} />
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={outOfStock || quantity >= product.stock}
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
              >
                <Plus size={16} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={outOfStock}
              onClick={() => handleAddToCart(false)}
            >
              <ShoppingBag size={18} />
              {outOfStock ? 'Out of Stock' : 'Add to Cart'}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-lg"
              disabled={outOfStock}
              onClick={() => handleAddToCart(true)}
            >
              Buy Now
            </button>
          </div>

          {product.specs && product.specs.length > 0 && (
            <div style={{ marginTop: '2rem' }}>
              <h2 style={{ fontSize: '1.05rem', marginBottom: '0.5rem' }}>Specifications</h2>
              <table className="specs-table">
                <tbody>
                  {product.specs.map((spec) => (
                    <tr key={spec.label}>
                      <th>{spec.label}</th>
                      <td>{spec.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
