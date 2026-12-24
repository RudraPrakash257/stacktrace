import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { ToastProvider } from '../context/ToastContext';
import './Layout.css';

export default function Layout() {
  return (
    <ToastProvider>
      <div className="app-shell">
        <Sidebar />
        <div className="main-area">
          <Topbar />
          <main className="page-content">
            <Outlet />
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
