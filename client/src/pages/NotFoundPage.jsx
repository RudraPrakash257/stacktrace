import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      background: 'var(--bg-base)',
      gap: 16,
      textAlign: 'center',
      padding: 24,
    }}>
      <div style={{ fontSize: 64 }}>🔮</div>
      <h1 style={{ fontSize: 32, fontWeight: 700, color: 'var(--text-primary)' }}>404</h1>
      <p style={{ color: 'var(--text-muted)', fontSize: 16 }}>
        This page doesn't exist or you don't have access to it.
      </p>
      <Link to="/" className="btn btn-primary">← Go home</Link>
    </div>
  );
}
