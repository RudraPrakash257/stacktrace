import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../hooks/useProjects';

const NAV_ITEMS = [
  { to: '/', icon: '🏠', label: 'Dashboard', end: true },
  { to: '/snippets', icon: '📋', label: 'Snippets' },
  { to: '/profile', icon: '👤', label: 'Profile' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { projects } = useProjects();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initials = user?.name
    ? user.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  return (
    <aside className="sidebar" aria-label="Navigation">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon" aria-hidden="true">⚡</div>
        <span className="sidebar-logo-text">StackTrace</span>
      </div>

      {/* Main navigation */}
      <div className="sidebar-section">
        <nav className="sidebar-nav" aria-label="Main">
          {NAV_ITEMS.map(({ to, icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `sidebar-link${isActive ? ' active' : ''}`
              }
            >
              <span className="sidebar-link-icon" aria-hidden="true">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Projects section */}
        {projects && projects.length > 0 && (
          <>
            <div className="sidebar-section-label">Projects</div>
            <nav className="sidebar-nav" aria-label="Projects">
              {projects.slice(0, 8).map((p) => (
                <NavLink
                  key={p.id}
                  to={`/projects/${p.id}`}
                  className={({ isActive }) =>
                    `sidebar-link${isActive ? ' active' : ''}`
                  }
                >
                  <span
                    className="sidebar-link-icon"
                    aria-hidden="true"
                    style={{ fontSize: 10 }}
                  >
                    ●
                  </span>
                  <span className="truncate">{p.name}</span>
                </NavLink>
              ))}
            </nav>
          </>
        )}
      </div>

      {/* User footer */}
      <div className="sidebar-footer">
        <div className="sidebar-user" onClick={handleLogout} title="Sign out" role="button" tabIndex={0}>
          <div className="sidebar-avatar">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} />
            ) : (
              initials
            )}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.name || 'User'}</div>
            <div className="sidebar-user-email">{user?.email}</div>
          </div>
          <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>→</span>
        </div>
      </div>
    </aside>
  );
}
