import { useLocation } from 'react-router-dom';

const ROUTE_TITLES = {
  '/': 'Dashboard',
  '/snippets': 'Snippets',
  '/profile': 'Profile',
};

export default function Topbar() {
  const { pathname } = useLocation();

  // Derive title from path
  let title = ROUTE_TITLES[pathname] || '';
  if (!title) {
    if (pathname.includes('/tasks')) title = 'Tasks';
    else if (pathname.includes('/bugs')) title = 'Bug Tracker';
    else if (pathname.includes('/docs')) title = 'Docs';
    else if (pathname.includes('/projects/')) title = 'Project';
  }

  return (
    <header className="topbar">
      <h1 className="topbar-title" style={{ fontSize: 16, margin: 0 }}>
        {title}
      </h1>
      <div className="topbar-actions">
        {/* Placeholder for future search / notifications */}
      </div>
    </header>
  );
}
