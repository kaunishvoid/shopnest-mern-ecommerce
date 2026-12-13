import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { clearAuthError, loginUser } from '../store/authSlice.js';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { user, loading, error } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  async function handleSubmit(e) {
    e.preventDefault();
    await dispatch(loginUser({ email, password }));
  }

  return (
    <div className="container" style={{ paddingTop: '3rem', maxWidth: '460px' }}>
      <div className="surface-card" style={{ padding: '2rem' }}>
        <h1 className="section-title" style={{ marginBottom: '0.35rem' }}>
          Welcome back
        </h1>
        <p className="section-subtitle" style={{ marginBottom: '1.5rem' }}>
          Sign in to manage your cart, checkout, and order history.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-email" className="form-label">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              className="form-input"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="form-input"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p style={{ marginTop: '1.25rem', fontSize: '0.9rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
          New to ShopNest?{' '}
          <Link to="/register" state={{ from: redirectTo }} style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
            Create an account
          </Link>
        </p>

        <div className="alert alert-info" style={{ marginTop: '1rem', marginBottom: 0, fontSize: '0.82rem' }}>
          <strong>Local Admin Access:</strong> Register an account and run{' '}
          <code>npm run promote-admin -- &lt;your-email&gt;</code> in the terminal to test the protected admin dashboard.
        </div>
      </div>
    </div>
  );
}
