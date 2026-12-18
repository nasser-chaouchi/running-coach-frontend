import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import WakeBanner from './WakeBanner';

const links = [
  { to: '/', label: 'Tableau de bord', end: true },
  { to: '/activities', label: 'Activités' },
  { to: '/plan', label: 'Plan' },
  { to: '/settings', label: 'Réglages' },
];

export default function Layout() {
  const { session, signOut } = useAuth();
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <span className="brand">Running Coach</span>
          <nav aria-label="Navigation principale">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <button type="button" className="link" onClick={() => void signOut()}>
            Se déconnecter
            <span className="visually-hidden"> ({session?.user.email})</span>
          </button>
        </div>
      </header>
      <WakeBanner />
      <main>
        <Outlet />
      </main>
    </>
  );
}
