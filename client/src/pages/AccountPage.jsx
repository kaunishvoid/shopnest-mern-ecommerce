import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { EmptyState } from '../components/EmptyState.jsx';
import { Pagination } from '../components/Pagination.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useToast } from '../components/useToast.js';
import { apiRequest, formatCurrency } from '../services/api.js';
import { updateUserProfile } from '../store/authSlice.js';

export function AccountPage() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [orderPage, setOrderPage] = useState(1);
  const [orderPagination, setOrderPagination] = useState({ page: 1, totalPages: 1 });
  const [ordersLoading, setOrdersLoading] = useState(true);

  const [addresses, setAddresses] = useState([]);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: true
  });

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || ''
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadOrders() {
      setOrdersLoading(true);
      try {
        const res = await apiRequest(`/orders/mine?page=${orderPage}&limit=8`);
        if (active) {
          setOrders(res.data.orders || []);
          setOrderPagination(res.data.pagination || { page: 1, totalPages: 1 });
        }
      } catch (err) {
        if (active) showToast(err.message, 'error');
      } finally {
        if (active) setOrdersLoading(false);
      }
    }
    loadOrders();
    return () => {
      active = false;
    };
  }, [orderPage, showToast]);

  useEffect(() => {
    let active = true;
    async function loadAddresses() {
      try {
        const res = await apiRequest('/addresses');
        if (active) setAddresses(res.data.addresses || []);
      } catch {
        // Ignore initial fetch error
      }
    }
    loadAddresses();
    return () => {
      active = false;
    };
  }, []);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    const result = await dispatch(updateUserProfile(profileForm));
    setSavingProfile(false);
    if (updateUserProfile.fulfilled.match(result)) {
      showToast('Profile updated');
    } else {
      showToast(result.payload || 'Failed to update profile', 'error');
    }
  }

  async function handleAddAddress(e) {
    e.preventDefault();
    try {
      const res = await apiRequest('/addresses', {
        method: 'POST',
        body: JSON.stringify(addrForm)
      });
      setAddresses((prev) => [res.data.address, ...prev]);
      setAddrForm({
        label: 'Home',
        fullName: user?.name || '',
        phone: user?.phone || '',
        street: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        isDefault: false
      });
      showToast('Address saved');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleDeleteAddress(id) {
    try {
      await apiRequest(`/addresses/${id}`, { method: 'DELETE' });
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Address removed');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div className="container" style={{ paddingTop: '2rem' }}>
      <div className="section-header">
        <div>
          <h1 className="section-title">My Account</h1>
          <p className="section-subtitle">
            Signed in as <strong>{user?.email}</strong> ({user?.role})
          </p>
        </div>
        {user?.role === 'admin' && (
          <Link to="/admin" className="btn btn-primary btn-sm">
            Open Admin Dashboard
          </Link>
        )}
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'orders' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('orders')}
        >
          <Package size={15} /> Order History
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'addresses' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('addresses')}
        >
          <MapPin size={15} /> Saved Addresses ({addresses.length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'profile' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('profile')}
        >
          <User size={15} /> Profile Details
        </button>
      </div>

      {tab === 'orders' && (
        <div>
          {ordersLoading ? (
            <div className="skeleton" style={{ height: '200px' }} />
          ) : orders.length === 0 ? (
            <EmptyState
              icon={<Package size={24} />}
              title="No orders yet"
              description="Once you place an order, you can track its payment and delivery updates right here."
              action={
                <Link to="/products" className="btn btn-primary">
                  Start Shopping
                </Link>
              }
            />
          ) : (
            <>
              <div className="surface-card table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Date</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td>
                          <strong>{order.orderNumber}</strong>
                        </td>
                        <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                        <td>{order.items?.reduce((s, i) => s + i.quantity, 0)} item(s)</td>
                        <td>
                          <strong>{formatCurrency(order.total)}</strong>
                        </td>
                        <td>
                          <StatusBadge status={order.status} />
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
                page={orderPagination.page}
                totalPages={orderPagination.totalPages}
                onPageChange={setOrderPage}
              />
            </>
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: '1.25rem'
          }}
        >
          <form className="surface-card" style={{ padding: '1.35rem' }} onSubmit={handleAddAddress}>
            <h2 style={{ margin: '0 0 1rem', fontSize: '1.1rem' }}>Add New Address</h2>
            <div className="form-group">
              <label htmlFor="addr-label" className="form-label">Label</label>
              <input
                id="addr-label"
                className="form-input"
                value={addrForm.label}
                onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label htmlFor="addr-name" className="form-label">Full name</label>
              <input
                id="addr-name"
                className="form-input"
                required
                value={addrForm.fullName}
                onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label htmlFor="addr-phone" className="form-label">Phone</label>
              <input
                id="addr-phone"
                className="form-input"
                required
                value={addrForm.phone}
                onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label htmlFor="addr-street" className="form-label">Street</label>
              <input
                id="addr-street"
                className="form-input"
                required
                value={addrForm.street}
                onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-group">
                <label htmlFor="addr-city" className="form-label">City</label>
                <input
                  id="addr-city"
                  className="form-input"
                  required
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label htmlFor="addr-state" className="form-label">State</label>
                <input
                  id="addr-state"
                  className="form-input"
                  required
                  value={addrForm.state}
                  onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="addr-postal" className="form-label">Postal code</label>
              <input
                id="addr-postal"
                className="form-input"
                required
                value={addrForm.postalCode}
                onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={15} /> Save Address
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {addresses.length === 0 ? (
              <EmptyState
                icon={<MapPin size={22} />}
                title="No saved addresses"
                description="Save a shipping address to speed up future checkouts."
              />
            ) : (
              addresses.map((addr) => (
                <div key={addr.id} className="surface-card" style={{ padding: '1.15rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{addr.label || 'Address'}</strong>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label="Delete address"
                      onClick={() => handleDeleteAddress(addr.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                    <div>{addr.fullName} · {addr.phone}</div>
                    <div>{addr.street}</div>
                    <div>{addr.city}, {addr.state} {addr.postalCode}, {addr.country}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form className="surface-card" style={{ padding: '1.5rem', maxWidth: '500px' }} onSubmit={handleSaveProfile}>
          <h2 style={{ margin: '0 0 1rem', fontSize: '1.1rem' }}>Profile Information</h2>
          <div className="form-group">
            <label htmlFor="prof-name" className="form-label">Full name</label>
            <input
              id="prof-name"
              className="form-input"
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label htmlFor="prof-phone" className="form-label">Phone number</label>
            <input
              id="prof-phone"
              className="form-input"
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={savingProfile}>
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}
    </div>
  );
}
