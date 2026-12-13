export function EmptyState({ icon, title, description, action }) {
  return (
    <div
      className="surface-card"
      style={{
        padding: '3rem 1.5rem',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.75rem'
      }}
    >
      {icon && (
        <div
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '999px',
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--accent-primary)',
            display: 'grid',
            placeItems: 'center'
          }}
        >
          {icon}
        </div>
      )}
      <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{title}</h3>
      {description && (
        <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: '420px', fontSize: '0.94rem' }}>
          {description}
        </p>
      )}
      {action && <div style={{ marginTop: '0.5rem' }}>{action}</div>}
    </div>
  );
}
