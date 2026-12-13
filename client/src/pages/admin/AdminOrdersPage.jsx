import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ORDER_STATUSES } from '../../../../shared/constants.js';
import { Pagination } from '../../components/Pagination.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { useToast } from '../../components/useToast.js';
import { apiRequest, formatCurrency } from '../../services/api.js';

export function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '12',
        status: statusFilter
      });
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest(`/admin/orders?${params.toString()}`);
      setOrders(res.data.orders || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search, showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleStatusChange(orderId, nextStatus) {
    try {
      const res = await apiRequest(`/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus })
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.data.order : o)));
      showToast(`Order marked ${nextStatus.replace(/_/g, ' ')}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <input
          type="search"
          className="form-input"
          style={{ maxWidth: '260px' }}
          placeholder="Search order # or recipient..."
          aria-label="Search admin orders"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          className="form-select"
          style={{ width: 'auto' }}
          aria-label="Filter orders by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: '240px' }} />
      ) : (
        <>
          <div className="surface-card table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Update Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td><strong>{order.orderNumber}</strong></td>
                    <td>
                      <div>{order.user?.name || order.shippingAddress?.fullName}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {order.user?.email}
                      </div>
                    </td>
                    <td><strong>{formatCurrency(order.total)}</strong></td>
                    <td><StatusBadge status={order.payment?.status} /></td>
                    <td><StatusBadge status={order.status} /></td>
                    <td>
                      <select
                        className="form-select"
                        style={{ width: 'auto', padding: '0.35rem 0.6rem', fontSize: '0.84rem' }}
                        aria-label={`Update status for ${order.orderNumber}`}
                        value={order.status}
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <Link to={`/orders/${order.id}`} className="btn btn-secondary btn-sm">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
