import { Link } from 'react-router-dom';
import './Footer.css';

export function Footer({ health }) {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <span className="brand-mark" aria-hidden="true">
                SN
              </span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 600 }}>
                ShopNest
              </span>
            </div>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: '320px' }}>
              Thoughtful objects for modern living. Curated workspace tools, acoustic gear, ceramic homeware, and everyday carry.
            </p>
          </div>

          <div>
            <h4 className="footer-heading">Shop</h4>
            <ul className="footer-list">
              <li><Link to="/products">All Products</Link></li>
              <li><Link to="/products?category=Workspace">Workspace</Link></li>
              <li><Link to="/products?category=Audio+%26+Tech">Audio & Tech</Link></li>
              <li><Link to="/products?category=Home+%26+Living">Home & Living</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">Account</h4>
            <ul className="footer-list">
              <li><Link to="/account">Profile & Orders</Link></li>
              <li><Link to="/cart">Shopping Cart</Link></li>
              <li><Link to="/checkout">Checkout</Link></li>
              <li><Link to="/login">Sign In</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">Environment</h4>
            <ul className="footer-list">
              <li>Storage: {health?.storageMode || 'checking...'}</li>
              <li>Payments: {health?.razorpayMode || 'checking...'}</li>
              <li>Media: {health?.cloudinaryConfigured ? 'Cloudinary' : 'Local uploads'}</li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} ShopNest. Original MERN E-Commerce Storefront.</span>
          <span>Free shipping on orders over ₹1,999</span>
        </div>
      </div>
    </footer>
  );
}
