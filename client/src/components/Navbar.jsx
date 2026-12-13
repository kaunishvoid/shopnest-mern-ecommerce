import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Search, ShieldCheck, ShoppingBag, User, X, LogOut } from 'lucide-react';
import { logoutUser } from '../store/authSlice.js';
import { selectCartCount } from '../store/cartSlice.js';
import './Navbar.css';

export function Navbar() {
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const cartCount = useSelector(selectCartCount);
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  function handleSearchSubmit(e) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : '/products');
    setMobileOpen(false);
  }

  async function handleLogout() {
    await dispatch(logoutUser());
    setMobileOpen(false);
    navigate('/');
  }

  return (
    <header className="navbar-wrap">
      <div className="container navbar-inner">
        <Link to="/" className="brand-link" aria-label="ShopNest Home">
          <span className="brand-mark" aria-hidden="true">
            SN
          </span>
          <span>ShopNest</span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          <NavLink to="/products" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            All Products
          </NavLink>
          <NavLink
            to="/products?category=Workspace"
            className="nav-link"
          >
            Workspace
          </NavLink>
          <NavLink
            to="/products?category=Audio+%26+Tech"
            className="nav-link"
          >
            Audio & Tech
          </NavLink>
          <NavLink
            to="/products?category=Home+%26+Living"
            className="nav-link"
          >
            Home & Living
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          <form className="nav-search-form" onSubmit={handleSearchSubmit} role="search">
            <Search size={15} className="nav-search-icon" aria-hidden="true" />
            <label htmlFor="desktop-nav-search" className="sr-only">
              Search products
            </label>
            <input
              id="desktop-nav-search"
              type="search"
              className="nav-search-input"
              placeholder="Search objects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </form>

          {user ? (
            <>
              <Link to="/account" className="btn btn-ghost btn-sm" aria-label="My Account">
                <User size={16} />
                <span className="hide-xs">{user.name.split(' ')[0]}</span>
              </Link>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="btn btn-secondary btn-sm"
                  title="Admin Dashboard"
                >
                  <ShieldCheck size={15} />
                  <span>Admin</span>
                </Link>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <Link to="/login" className="btn btn-ghost btn-sm">
              Sign in
            </Link>
          )}

          <Link to="/cart" className="cart-btn" aria-label={`Shopping cart with ${cartCount} items`}>
            <ShoppingBag size={17} />
            <span className="cart-count">{cartCount}</span>
          </Link>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <div className={`mobile-drawer ${mobileOpen ? 'open' : ''}`}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            type="search"
            className="form-input"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search products mobile"
          />
          <button type="submit" className="btn btn-primary btn-sm">
            Go
          </button>
        </form>
        <Link to="/products" className="nav-link" onClick={() => setMobileOpen(false)}>
          All Products
        </Link>
        <Link to="/products?category=Workspace" className="nav-link" onClick={() => setMobileOpen(false)}>
          Workspace
        </Link>
        <Link to="/products?category=Audio+%26+Tech" className="nav-link" onClick={() => setMobileOpen(false)}>
          Audio & Tech
        </Link>
        <Link to="/products?category=Home+%26+Living" className="nav-link" onClick={() => setMobileOpen(false)}>
          Home & Living
        </Link>
        <Link to="/products?category=Kitchen+%26+Coffee" className="nav-link" onClick={() => setMobileOpen(false)}>
          Kitchen & Coffee
        </Link>
        {user ? (
          <>
            <Link to="/account" className="nav-link" onClick={() => setMobileOpen(false)}>
              My Account & Orders
            </Link>
            {user.role === 'admin' && (
              <Link to="/admin" className="nav-link" onClick={() => setMobileOpen(false)}>
                Admin Dashboard
              </Link>
            )}
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Sign out
            </button>
          </>
        ) : (
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <Link to="/login" className="btn btn-secondary btn-sm" onClick={() => setMobileOpen(false)}>
              Sign in
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm" onClick={() => setMobileOpen(false)}>
              Create account
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
