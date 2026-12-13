const STATUS_MAP = {
  pending_payment: { label: 'Pending payment', variant: 'warning' },
  pending: { label: 'Pending', variant: 'warning' },
  paid: { label: 'Paid', variant: 'success' },
  processing: { label: 'Processing', variant: 'info' },
  shipped: { label: 'Shipped', variant: 'info' },
  delivered: { label: 'Delivered', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
  failed: { label: 'Failed', variant: 'danger' },
  refunded: { label: 'Refunded', variant: 'neutral' }
};

export function StatusBadge({ status }) {
  const meta = STATUS_MAP[status] || {
    label: String(status || 'unknown').replace(/_/g, ' '),
    variant: 'neutral'
  };
  return <span className={`badge badge-${meta.variant}`}>{meta.label}</span>;
}
