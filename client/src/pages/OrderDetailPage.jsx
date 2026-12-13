import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { apiRequest, formatCurrency } from '../services/api.js';

export function OrderDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isConfirmed = searchParams.get('confirmed') === '1';

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadOrder() {
      setLoading(true);
      try {
        const res = await apiRequest(`/orders/${id}`);
        if (active) setOrder(res.data.order);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadOrder();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: '2.5rem' }}>
        <div className="skeleton" style={{ height: '280px' }} />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container" style={{ paddingTop: '2.5rem' }}>
        <div className="alert alert-error">{error || 'Order not found'}</div>
        <Link to="/account" className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to account
        </Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      {isConfirmed && order.payment?.status === 'paid' && (
        <div
          className="surface-card"
          style={{
            padding: '1.35rem 1.5rem',
            marginBottom: '1.5rem',
            borderColor: '#bbf7d0',
            backgroundColor: '#f0fdf4',
            display: 'flex',
            alignItems: 'center',
            gap: '0.9rem'
          }}
        >
          <CheckCircle2 size={28} color="var(--success)" />
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--success)' }}>
              Order Confirmed — Thank you!
            </h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
              Your payment has been verified and order <strong>{order.orderNumber}</strong> is now queued for fulfillment.
            </p>
          </div>
        </div>
      )}

      <div className="section-header">
        <div>
          <Link to="/account" style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.4rem' }}>
            <ArrowLeft size={15} /> Back to Orders
          </Link>
          <h1 className="section-title">Order {order.orderNumber}</h1>
          <p className="section-subtitle">
            Placed on {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="split-layout">
        <div className="surface-card" style={{ padding: '1.35rem' }}>
          <h2 style={{ margin: '0 0 1rem', fontSize: '1.1rem' }}>Items Ordered</h2>
          {order.items.map((item, idx) => (
            <div
              key={`${item.product}-${idx}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                padding: '0.75rem 0',
                borderBottom: '1px solid var(--border-subtle)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <img
                  src={item.image || '/images/products/walnut-desk-shelf.svg'}
                  alt={item.name}
                  style={{ width: '60px', height: '54px', borderRadius: '8px', objectFit: 'cover' }}
                />
                <div>
                  <strong>{item.name}</strong>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    {formatCurrency(item.price)} × {item.quantity}
                  </div>
                </div>
              </div>
              <strong>{formatCurrency(item.price * item.quantity)}</strong>
            </div>
          ))}

          {order.statusHistory && order.statusHistory.length > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '0.65rem' }}>Status Timeline</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {order.statusHistory.map((entry, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      fontSize: '0.86rem',
                      padding: '0.55rem 0.75rem',
                      backgroundColor: 'var(--bg-subtle)',
                      borderRadius: 'var(--radius-sm)'
                    }}
                  >
                    <div>
                      <strong style={{ textTransform: 'capitalize' }}>
                        {entry.status.replace(/_/g, ' ')}
                      </strong>
                      {entry.note && <span style={{ color: 'var(--text-secondary)' }}> — {entry.note}</span>}
                    </div>
                    <span style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {new Date(entry.updatedAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="surface-card" style={{ padding: '1.25rem' }}>
            <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.05rem' }}>Shipping Address</h2>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <strong>{order.shippingAddress?.fullName}</strong>
              <div>{order.shippingAddress?.phone}</div>
              <div>{order.shippingAddress?.street}</div>
              <div>
                {order.shippingAddress?.city}, {order.shippingAddress?.state}{' '}
                {order.shippingAddress?.postalCode}
              </div>
              <div>{order.shippingAddress?.country}</div>
            </div>
          </div>

          <div className="surface-card" style={{ padding: '1.25rem' }}>
            <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.05rem' }}>Payment & Totals</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Gateway</span>
                <span style={{ textTransform: 'capitalize' }}>{order.payment?.provider || 'demo'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Payment Status</span>
                <StatusBadge status={order.payment?.status} />
              </div>
              {order.payment?.razorpayPaymentId && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  <span>Payment Ref</span>
                  <span>{order.payment.razorpayPaymentId}</span>
                </div>
              )}
              <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: '0.35rem 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Shipping</span>
                <span>{order.shippingFee === 0 ? 'Free' : formatCurrency(order.shippingFee)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.05rem' }}>
                <span>Total</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
