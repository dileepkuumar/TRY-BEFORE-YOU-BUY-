import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { ShoppingBag, Heart, LayoutDashboard, LogOut, Menu, X, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const dashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'store_owner' ? '/store' : '/dashboard';

  const handleLogout = () => {
    logout();
    navigate('/');
    setOpen(false);
  };

  const linkClass = ({ isActive }) =>
    `px-3 py-2 text-sm font-medium ${isActive ? 'text-brand-600' : 'text-slate-600 hover:text-brand-600'}`;

  const links = (
    <>
      <NavLink to="/search" className={linkClass} onClick={() => setOpen(false)}>
        Search
      </NavLink>
      {user && (
        <NavLink to="/wishlist" className={({ isActive }) => `flex items-center gap-1.5 px-3 py-2 text-sm font-medium ${isActive ? 'text-brand-600' : 'text-slate-600 hover:text-brand-600'}`} onClick={() => setOpen(false)}>
          <Heart size={16} /> Wishlist
        </NavLink>
      )}
      {user ? (
        <>
          <NavLink to={dashboardPath} className={({ isActive }) => `flex items-center gap-1.5 px-3 py-2 text-sm font-medium ${isActive ? 'text-brand-600' : 'text-slate-600 hover:text-brand-600'}`} onClick={() => setOpen(false)}>
            <LayoutDashboard size={16} /> Dashboard
          </NavLink>
          <button onClick={handleLogout} className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-red-600">
            <LogOut size={16} /> Logout
          </button>
        </>
      ) : (
        <>
          <Link to="/login" className="btn-ghost" onClick={() => setOpen(false)}>Login</Link>
          <Link to="/signup" className="btn-primary" onClick={() => setOpen(false)}>Sign up</Link>
        </>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">
            <ShoppingBag size={18} />
          </span>
          Try<span className="text-brand-600">BeforeYouBuy</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">{links}</nav>

        <button className="md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>

      {open && (
        <div className="flex flex-col gap-1 border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          {links}
        </div>
      )}
    </header>
  );
}
