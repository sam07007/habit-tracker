import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';

const navigation = [
  { to: '/', label: 'Home', icon: '⌂', end: true },
  { to: '/habits', label: 'Habits', icon: '◉' },
  { to: '/analytics', label: 'Analytics', icon: '▥' },
  { to: '/profile', label: 'Profile', icon: '○' }
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const shortcut = event => {
      if ((event.key === 'n' || event.key === 'N') && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        window.dispatchEvent(new Event('habitflow:new-habit'));
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  const signOut = async () => {
    try {
      await logout();
      navigate('/login');
    } catch {
      toast.error('Could not sign out. Please try again.');
    }
  };
  const activeTitle = navigation.find(item => item.to === location.pathname)?.label || 'Habit details';
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand"><span className="brand-mark">H</span><span>habitflow</span></NavLink>
        <p className="nav-caption">WORKSPACE</p>
        <nav aria-label="Main navigation">
          {navigation.map(item => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>{item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><span>✦</span><strong>Small steps add up.</strong><p>Consistency is built one day at a time.</p></div>
          <button className="sidebar-user" onClick={() => navigate('/profile')}>
            <span className="avatar">{user?.name?.slice(0, 1).toUpperCase()}</span>
            <span className="user-copy"><strong>{user?.name}</strong><small>Personal space</small></span><span aria-hidden="true">···</span>
          </button>
          <button className="signout-link" onClick={signOut}>Sign out</button>
        </div>
      </aside>
      <main className="main-area">
        <header className="mobile-header">
          <NavLink to="/" className="brand"><span className="brand-mark">H</span><span>habitflow</span></NavLink>
          <nav className="tablet-nav" aria-label="Main navigation">
            {navigation.map(item => <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => isActive ? 'active' : ''}>{item.label}</NavLink>)}
          </nav>
          <span className="mobile-page-title">{activeTitle}</span>
          <button className="mobile-logout" onClick={signOut} aria-label="Sign out">↪</button>
        </header>
        <Outlet />
      </main>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {navigation.map(item => (
          <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `bottom-link ${isActive ? 'active' : ''}`}>
            <span aria-hidden="true">{item.icon}</span><small>{item.label}</small>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
