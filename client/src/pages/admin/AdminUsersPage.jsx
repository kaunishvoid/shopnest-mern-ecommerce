import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Pagination } from '../../components/Pagination.jsx';
import { useToast } from '../../components/useToast.js';
import { apiRequest } from '../../services/api.js';

export function AdminUsersPage() {
  const { user: currentUser } = useSelector((state) => state.auth);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest(`/admin/users?${params.toString()}`);
      setUsers(res.data.users || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, showToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function updateUserField(userId, payload) {
    try {
      const res = await apiRequest(`/admin/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.data.user : u)));
      showToast('User updated');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <input
        type="search"
        className="form-input"
        style={{ maxWidth: '280px' }}
        placeholder="Search users by name or email..."
        aria-label="Search admin users"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
      />

      {loading ? (
        <div className="skeleton" style={{ height: '220px' }} />
      ) : (
        <>
          <div className="surface-card table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((usr) => {
                  const isSelf = usr.id === currentUser?.id;
                  return (
                    <tr key={usr.id}>
                      <td>
                        <strong>{usr.name}</strong> {isSelf && <span className="badge badge-neutral">You</span>}
                      </td>
                      <td>{usr.email}</td>
                      <td>
                        <select
                          className="form-select"
                          style={{ width: 'auto', padding: '0.35rem 0.6rem', fontSize: '0.84rem' }}
                          disabled={isSelf}
                          aria-label={`Role for ${usr.email}`}
                          value={usr.role}
                          onChange={(e) => updateUserField(usr.id, { role: e.target.value })}
                        >
                          <option value="customer">customer</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          disabled={isSelf}
                          className={`btn btn-sm ${usr.isActive !== false ? 'btn-secondary' : 'btn-danger'}`}
                          onClick={() => updateUserField(usr.id, { isActive: usr.isActive === false })}
                        >
                          {usr.isActive !== false ? 'Active' : 'Deactivated'}
                        </button>
                      </td>
                      <td>{new Date(usr.createdAt).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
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
