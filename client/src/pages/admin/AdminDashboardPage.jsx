import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, Package, ShoppingCart, Users } from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { apiRequest, formatCurrency } from '../../services/api.js';

export function AdminDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadSummary() {
      try {
        const res = await apiRequest('/admin/summary');
        if (active) setSummary(res.data.summary);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSummary();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <div className="skeleton" style={{ height: '240px' }} />;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  const cards = [
    {
      label: 'Total Sales (Paid)',
      value: formatCurrency(summary?.totalSales || 0),
      sub: `${summary?.paidOrders || 0} paid order(s)`,
      icon: IndianRupee
    },
    {
      label: 'Total Orders',
      value: summary?.totalOrders || 0,
      sub: 'Across all statuses',
      icon: ShoppingCart
    },
    {
      label: 'Products',
      value: summary?.totalProducts || 0,
      sub: `${summary?.lowStockProducts || 0} low stock (≤ 5)`,
      icon: Package
    },
    {
      label: 'Registered Users',
      value: summary?.totalUsers || 0,
      sub: 'Customers & admins',
      icon: Users
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '1rem'
        }}
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="surface-card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {card.label}
                </span>
                <Icon size={18} color="var(--accent-primary)" />
              </div>
              <div style={{ fontSize: '1.65rem', fontWeight: 700 }}>{card.value}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                {card.sub}
              </div>
            </div>
          );
        })}
      </div>

      <div className="surface-card" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Recent Orders</h2>
          <Link to="/admin/orders" className="btn btn-secondary btn-sm">
            Manage all orders
          </Link>
        </div>

        {!summary?.recentOrders?.length ? (
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>No orders placed yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {summary.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>{order.orderNumber}</strong></td>
                    <td>{order.user?.name || order.shippingAddress?.fullName}</td>
                    <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                    <td><strong>{formatCurrency(order.total)}</strong></td>
                    <td><StatusBadge status={order.status} /></td>
                    <td>
                      <Link to={`/orders/${order.id}`} className="btn btn-ghost btn-sm">
                        Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
