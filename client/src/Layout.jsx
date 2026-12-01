import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api } from './api';
import { useAuth } from './AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [alertCount, setAlertCount] = useState(0);

  // The number on the Alerts link comes from the server and refreshes every 30 seconds.
  useEffect(() => {
    let stopped = false;
    async function load() {
      try {
        const d = await api('/api/alerts');
        if (!stopped) setAlertCount(d.count);
      } catch {
        // the badge is not important enough to show an error for
      }
    }
    load();
    const timer = setInterval(load, 30000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);

  function signOut() {
    logout();
    navigate('/login');
  }

  return (
    <div>
      <header className="topbar">
        <strong className="brand">Restaurant Orders</strong>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/orders">Orders</NavLink>
          <NavLink to="/alerts">
            Alerts {alertCount > 0 && <span className="badge">{alertCount}</span>}
          </NavLink>
          <NavLink to="/menu">Menu</NavLink>
        </nav>
        <div className="who">
          {user.name} ({user.role})
          <button className="link" onClick={signOut}>Sign out</button>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </div>
  );
}