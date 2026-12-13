import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="container" style={{ paddingTop: '4rem', textAlign: 'center' }}>
      <h1 className="display-heading" style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>
        Page not found
      </h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
        The page you requested does not exist or has been moved.
      </p>
      <Link to="/" className="btn btn-primary">
        Return to Storefront
      </Link>
    </div>
  );
}
