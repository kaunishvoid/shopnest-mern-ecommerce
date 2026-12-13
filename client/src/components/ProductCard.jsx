import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { ShoppingBag, Star } from 'lucide-react';
import { formatCurrency } from '../services/api.js';
import { addToCart } from '../store/cartSlice.js';
import { useToast } from './useToast.js';
import './ProductCard.css';

export function ProductCard({ product }) {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const outOfStock = product.stock <= 0;
  const discountPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  function handleQuickAdd(e) {
    e.preventDefault();
    if (outOfStock) return;
    dispatch(addToCart({ product, quantity: 1 }));
    showToast(`Added ${product.name} to cart`);
  }

  return (
    <article className="product-card">
      <Link to={`/products/${product.slug || product.id}`} className="product-card-media">
        <img
          src={product.images?.[0]?.url || '/images/products/walnut-desk-shelf.svg'}
          alt={product.images?.[0]?.alt || product.name}
          loading="lazy"
        />
        {discountPct > 0 && <span className="product-card-tag">Save {discountPct}%</span>}
      </Link>

      <div className="product-card-body">
        <div className="product-card-meta">
          <span>{product.category}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
            <Star size={13} fill="#D97706" color="#D97706" />
            {Number(product.rating || 4.7).toFixed(1)}
          </span>
        </div>

        <Link to={`/products/${product.slug || product.id}`}>
          <h3 className="product-card-title">{product.name}</h3>
        </Link>

        {product.shortDescription && (
          <p className="product-card-desc">{product.shortDescription}</p>
        )}

        <div className="product-card-footer">
          <div>
            <div className="product-price-group">
              <span className="product-price">{formatCurrency(product.price)}</span>
              {product.compareAtPrice > product.price && (
                <span className="product-compare-price">
                  {formatCurrency(product.compareAtPrice)}
                </span>
              )}
            </div>
            <span
              style={{
                fontSize: '0.75rem',
                color: outOfStock ? 'var(--danger)' : product.stock <= 5 ? 'var(--warning)' : 'var(--success)',
                fontWeight: 600
              }}
            >
              {outOfStock ? 'Out of stock' : product.stock <= 5 ? `Only ${product.stock} left` : 'In stock'}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleQuickAdd}
            disabled={outOfStock}
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingBag size={15} />
            {outOfStock ? 'Sold out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
