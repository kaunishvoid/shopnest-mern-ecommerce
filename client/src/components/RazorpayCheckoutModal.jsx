import { useState } from 'react';
import { CreditCard, ShieldCheck, X, AlertTriangle } from 'lucide-react';
import { apiRequest, formatCurrency } from '../services/api.js';
import './RazorpayCheckoutModal.css';

export function RazorpayCheckoutModal({
  open,
  order,
  paymentOrder,
  onSuccess,
  onFailure,
  onClose
}) {
  const [processing, setProcessing] = useState(false);

  if (!open || !order || !paymentOrder) return null;

  async function handleDemoOutcome(outcome) {
    setProcessing(true);
    try {
      const authRes = await apiRequest('/payments/demo-authorize', {
        method: 'POST',
        body: JSON.stringify({
          razorpayOrderId: paymentOrder.razorpayOrderId,
          outcome
        })
      });

      if (!authRes.data.authorized) {
        onFailure('Payment was declined in the Demo Gateway simulator. You can retry safely.');
        return;
      }

      const verifyRes = await apiRequest('/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          orderId: order.id,
          razorpay_order_id: authRes.data.razorpay_order_id,
          razorpay_payment_id: authRes.data.razorpay_payment_id,
          razorpay_signature: authRes.data.razorpay_signature
        })
      });

      onSuccess(verifyRes.data.order);
    } catch (err) {
      onFailure(err.message || 'Payment verification failed');
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="demo-pay-title">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <div style={{ fontSize: '0.76rem', opacity: 0.85, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Razorpay Test / Demo Simulator
            </div>
            <h2 id="demo-pay-title" style={{ margin: '0.15rem 0 0', fontSize: '1.15rem' }}>
              ShopNest Secure Checkout
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={processing}
            aria-label="Close payment window"
            style={{
              background: 'none',
              border: 'none',
              color: '#fff',
              cursor: 'pointer'
            }}
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div
            className="alert alert-info"
            style={{ display: 'flex', gap: '0.55rem', alignItems: 'flex-start', fontSize: '0.84rem' }}
          >
            <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              <strong>Local Demo Gateway:</strong> No Razorpay keys are configured in <code>.env</code>, so this simulator generates an HMAC-SHA256 signature on the backend and verifies it via <code>/api/payments/verify</code>.
            </span>
          </div>

          <div
            style={{
              padding: '0.95rem 1rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-subtle)',
              marginBottom: '1.15rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Order {order.orderNumber}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Ref: {paymentOrder.razorpayOrderId}
              </div>
            </div>
            <div style={{ fontSize: '1.3rem', fontWeight: 700 }}>{formatCurrency(order.total)}</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={processing}
              onClick={() => handleDemoOutcome('success')}
            >
              <CreditCard size={18} />
              {processing ? 'Verifying signature...' : 'Simulate Payment Success'}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              disabled={processing}
              onClick={() => handleDemoOutcome('failure')}
            >
              <AlertTriangle size={16} />
              Simulate Payment Failure
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
