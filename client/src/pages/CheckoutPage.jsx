import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, MapPin } from 'lucide-react';
import { RazorpayCheckoutModal } from '../components/RazorpayCheckoutModal.jsx';
import { useToast } from '../components/useToast.js';
import { apiRequest, formatCurrency } from '../services/api.js';
import { clearCart, selectCartItems, selectCartTotals } from '../store/cartSlice.js';

export function CheckoutPage() {
  const items = useSelector(selectCartItems);
  const totals = useSelector(selectCartTotals);
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [saveAddressToProfile, setSaveAddressToProfile] = useState(true);
  const [form, setForm] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India'
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [demoModalState, setDemoModalState] = useState({
    open: false,
    order: null,
    paymentOrder: null
  });

  useEffect(() => {
    let active = true;
    async function loadAddresses() {
      try {
        const res = await apiRequest('/addresses');
        if (!active) return;
        const list = res.data.addresses || [];
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setForm({
            fullName: def.fullName,
            phone: def.phone,
            street: def.street,
            city: def.city,
            state: def.state,
            postalCode: def.postalCode,
            country: def.country || 'India'
          });
          setSaveAddressToProfile(false);
        }
      } catch {
        // Non-blocking if user has no addresses yet
      }
    }
    loadAddresses();
    return () => {
      active = false;
    };
  }, []);

  if (items.length === 0) {
    return (
      <div className="container" style={{ paddingTop: '2.5rem' }}>
        <div className="alert alert-info">
          Your cart is empty. Add products before proceeding to checkout.
        </div>
        <Link to="/products" className="btn btn-primary">
          Return to Catalog
        </Link>
      </div>
    );
  }

  function applySavedAddress(addr) {
    setForm({
      fullName: addr.fullName,
      phone: addr.phone,
      street: addr.street,
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country || 'India'
    });
    setSaveAddressToProfile(false);
  }

  function handlePaymentConfirmed(confirmedOrder) {
    setDemoModalState({ open: false, order: null, paymentOrder: null });
    dispatch(clearCart());
    showToast('Payment verified! Order confirmed.');
    navigate(`/orders/${confirmedOrder.id}?confirmed=1`, { replace: true });
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      if (saveAddressToProfile) {
        try {
          await apiRequest('/addresses', {
            method: 'POST',
            body: JSON.stringify({ ...form, label: 'Default', isDefault: savedAddresses.length === 0 })
          });
        } catch {
          // Do not block checkout if optional address save fails
        }
      }

      const res = await apiRequest('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          shippingAddress: form
        })
      });

      const { order, paymentOrder } = res.data;

      if (paymentOrder.mode === 'razorpay' && window.Razorpay) {
        const rz = new window.Razorpay({
          key: paymentOrder.keyId,
          amount: paymentOrder.amount,
          currency: paymentOrder.currency,
          name: 'ShopNest',
          description: `Order ${order.orderNumber}`,
          order_id: paymentOrder.razorpayOrderId,
          prefill: {
            name: form.fullName,
            email: user?.email || '',
            contact: form.phone
          },
          theme: { color: '#1B4332' },
          handler: async (response) => {
            try {
              const verifyRes = await apiRequest('/payments/verify', {
                method: 'POST',
                body: JSON.stringify({
                  orderId: order.id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature
                })
              });
              handlePaymentConfirmed(verifyRes.data.order);
            } catch (err) {
              setError(err.message || 'Payment verification failed');
            }
          },
          modal: {
            ondismiss: () => {
              setError('Payment window was closed before completion. You can try again.');
            }
          }
        });
        rz.on('payment.failed', (resp) => {
          setError(resp?.error?.description || 'Razorpay test payment failed. Please retry.');
        });
        rz.open();
      } else {
        setDemoModalState({ open: true, order, paymentOrder });
      }
    } catch (err) {
      setError(err.message || 'Could not start checkout');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      <h1 className="section-title" style={{ marginBottom: '0.35rem' }}>
        Checkout
      </h1>
      <p className="section-subtitle" style={{ marginBottom: '1.5rem' }}>
        Review your shipping details and complete payment securely.
      </p>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="split-layout">
        <form className="surface-card" style={{ padding: '1.5rem' }} onSubmit={handlePlaceOrder}>
          <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem' }}>Shipping Address</h2>

          {savedAddresses.length > 0 && (
            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                Saved addresses
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => applySavedAddress(addr)}
                  >
                    <MapPin size={14} />
                    {addr.label}: {addr.city} ({addr.postalCode})
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="ship-name" className="form-label">
                Full name
              </label>
              <input
                id="ship-name"
                className="form-input"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label htmlFor="ship-phone" className="form-label">
                Phone number
              </label>
              <input
                id="ship-phone"
                className="form-input"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="ship-street" className="form-label">
              Street address
            </label>
            <input
              id="ship-street"
              className="form-input"
              required
              placeholder="House/Flat no., building, street"
              value={form.street}
              onChange={(e) => setForm({ ...form, street: e.target.value })}
            />
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="ship-city" className="form-label">
                City
              </label>
              <input
                id="ship-city"
                className="form-input"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label htmlFor="ship-state" className="form-label">
                State
              </label>
              <input
                id="ship-state"
                className="form-input"
                required
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="ship-postal" className="form-label">
                Postal code
              </label>
              <input
                id="ship-postal"
                className="form-input"
                required
                value={form.postalCode}
                onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label htmlFor="ship-country" className="form-label">
                Country
              </label>
              <input
                id="ship-country"
                className="form-input"
                required
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
              />
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
            <input
              type="checkbox"
              checked={saveAddressToProfile}
              onChange={(e) => setSaveAddressToProfile(e.target.checked)}
            />
            Save this shipping address to my account
          </label>

          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
            <Lock size={17} />
            {submitting ? 'Creating order...' : `Pay ${formatCurrency(totals.total)}`}
          </button>
        </form>

        <aside className="surface-card" style={{ padding: '1.35rem' }}>
          <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem' }}>Order Review</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
            {items.map((item) => (
              <div
                key={item.productId}
                style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', fontSize: '0.9rem' }}
              >
                <span>
                  {item.name} × {item.quantity}
                </span>
                <strong>{formatCurrency(item.price * item.quantity)}</strong>
              </div>
            ))}
          </div>

          <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: '0.75rem 0' }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.92rem' }}>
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
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.08rem', marginTop: '0.35rem' }}>
              <span>Total</span>
              <span>{formatCurrency(totals.total)}</span>
            </div>
          </div>
        </aside>
      </div>

      <RazorpayCheckoutModal
        open={demoModalState.open}
        order={demoModalState.order}
        paymentOrder={demoModalState.paymentOrder}
        onSuccess={handlePaymentConfirmed}
        onFailure={(msg) => {
          setDemoModalState({ open: false, order: null, paymentOrder: null });
          setError(msg);
        }}
        onClose={() => setDemoModalState({ open: false, order: null, paymentOrder: null })}
      />
    </div>
  );
}
