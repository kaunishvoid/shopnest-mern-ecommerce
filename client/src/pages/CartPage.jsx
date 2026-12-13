import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.jsx';
import { formatCurrency } from '../services/api.js';
import {
  clearCart,
  removeFromCart,
  selectCartItems,
  selectCartTotals,
  updateCartQuantity
} from '../store/cartSlice.js';

export function CartPage() {
  const items = useSelector(selectCartItems);
  const totals = useSelector(selectCartTotals);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="container" style={{ paddingTop: '2.5rem' }}>
        <EmptyState
          icon={<ShoppingBag size={24} />}
          title="Your cart is empty"
          description="Looks like you haven't added any ShopNest pieces yet. Browse our curated catalog to get started."
          action={
            <Link to="/products" className="btn btn-primary">
              Browse Products
            </Link>
          }
        />
      </div>
    );
  }

  const remainingForFreeShipping = Math.max(0, totals.freeShippingThreshold - totals.subtotal);

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      <div className="section-header">
        <div>
          <h1 className="section-title">Shopping Cart</h1>
          <p className="section-subtitle">
            {remainingForFreeShipping === 0
              ? 'You unlocked free express shipping!'
              : `Add ${formatCurrency(remainingForFreeShipping)} more for free shipping.`}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => dispatch(clearCart())}
        >
          Clear cart
        </button>
      </div>

      <div className="split-layout">
        <div className="surface-card" style={{ padding: '0.5rem 1.25rem' }}>
          {items.map((item) => (
            <div
              key={item.productId}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                padding: '1rem 0',
                borderBottom: '1px solid var(--border-subtle)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', minWidth: '220px', flex: 1 }}>
                <img
                  src={item.image || '/images/products/walnut-desk-shelf.svg'}
                  alt={item.name}
                  style={{
                    width: '76px',
                    height: '68px',
                    borderRadius: 'var(--radius-md)',
                    objectFit: 'cover',
                    backgroundColor: 'var(--bg-subtle)'
                  }}
                />
                <div>
                  <Link
                    to={`/products/${item.slug || item.productId}`}
                    style={{ fontWeight: 600, display: 'block' }}
                  >
                    {item.name}
                  </Link>
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    {formatCurrency(item.price)} each
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div className="qty-stepper">
                  <button
                    type="button"
                    aria-label={`Decrease quantity of ${item.name}`}
                    onClick={() =>
                      dispatch(
                        updateCartQuantity({
                          productId: item.productId,
                          quantity: item.quantity - 1
                        })
                      )
                    }
                  >
                    <Minus size={14} />
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    type="button"
                    aria-label={`Increase quantity of ${item.name}`}
                    disabled={item.quantity >= (item.stock || 50)}
                    onClick={() =>
                      dispatch(
                        updateCartQuantity({
                          productId: item.productId,
                          quantity: item.quantity + 1
                        })
                      )
                    }
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <strong style={{ minWidth: '82px', textAlign: 'right' }}>
                  {formatCurrency(item.price * item.quantity)}
                </strong>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => dispatch(removeFromCart(item.productId))}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="surface-card" style={{ padding: '1.35rem' }}>
          <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem' }}>Order Summary</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.94rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
              <span>{formatCurrency(totals.subtotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Shipping</span>
              <span>
                {totals.shippingFee === 0 ? 'Free' : formatCurrency(totals.shippingFee)}
              </span>
            </div>
            <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: '0.4rem 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 700 }}>
              <span>Total</span>
              <span>{formatCurrency(totals.total)}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '1.25rem' }}
            onClick={() => navigate('/checkout')}
          >
            Proceed to Checkout
            <ArrowRight size={17} />
          </button>
        </aside>
      </div>
    </div>
  );
}
