import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const link = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isActive ? 'bg-white/15 text-white' : 'text-white/70 hover:text-white'}`;

export function Brand({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2 font-display text-xl font-extrabold ${className}`}>
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
        <path d="M3 9a2 2 0 0 1 2-2h22a2 2 0 0 1 2 2v3.4a3.6 3.6 0 0 0 0 7.2V23a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3.4a3.6 3.6 0 0 0 0-7.2z" fill="#FFC53D" />
        <path d="M21 8.5v15" stroke="#15133B" strokeWidth="2" strokeDasharray="2.4 2.4" />
      </svg>
      Stubby
    </span>
  );
}

export function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="bg-ink text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
        <NavLink to="/" aria-label="Stubby home">
          <Brand />
        </NavLink>
        <nav aria-label="Main" className="order-3 flex w-full gap-1 sm:order-none sm:w-auto">
          <NavLink to="/" end className={link}>
            Events
          </NavLink>
          <NavLink to="/bookings" className={link}>
            My bookings
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/analytics" className={link}>
              Analytics
            </NavLink>
          )}
        </nav>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden text-white/70 sm:inline">
            {user?.name}
            {user?.role === 'admin' && <span className="ml-2 rounded-md bg-stub px-1.5 py-0.5 text-xs font-bold text-ink">Admin</span>}
          </span>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="rounded-lg px-3 py-2 font-semibold text-white/80 ring-1 ring-white/25 hover:bg-white/10"
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
