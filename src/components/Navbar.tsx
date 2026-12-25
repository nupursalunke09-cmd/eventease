import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  CalendarHeart,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { api, subscribeDataChanges } from '../services/api';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/events', label: 'Events' },
  { to: '/packages', label: 'Packages' },
  { to: '/vendors', label: 'Vendors' },
  { to: '/booking', label: 'Book Event' },
];

export default function Navbar() {
  const { user, signOut, isLiveSupabase } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const isHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    const loadNotifs = async () => {
      const list = await api.getNotifications(user.id);
      setUnreadCount(list.filter((n) => !n.is_read).length);
    };
    loadNotifs();
    return subscribeDataChanges(loadNotifs);
  }, [user]);

  const dashboardPath =
    user?.role === 'admin'
      ? '/dashboard/admin'
      : user?.role === 'organizer'
      ? '/dashboard/organizer'
      : '/dashboard/customer';

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const navBg =
    scrolled || !isHome
      ? 'bg-navy-950/95 backdrop-blur-md border-b border-gold-500/20 shadow-luxury'
      : 'bg-gradient-to-b from-navy-950/85 via-navy-950/45 to-transparent border-b border-white/5';

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${navBg}`}>
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link to="/" className="group flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold-400/60 bg-navy-900 shadow-gold transition-transform duration-300 group-hover:scale-105">
            <Sparkles className="h-5 w-5 text-gold-300" />
          </div>
          <div className="leading-none">
            <span className="font-serif text-2xl font-semibold tracking-wide text-ivory-50">
              Event<span className="text-gold-400">Ease</span>
            </span>
            <p className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.26em] text-gold-300/80">
              Luxury Celebrations
            </p>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative py-1 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                  isActive ? 'text-gold-300' : 'text-ivory-100/85 hover:text-gold-200'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-gold-400"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          {!isLiveSupabase && (
            <span
              title="Running with local preview database. Connect Supabase credentials in .env for live cloud sync."
              className="rounded-full border border-gold-400/30 bg-gold-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-gold-200"
            >
              Preview Mode
            </span>
          )}

          {user ? (
            <div className="relative flex items-center gap-2">
              <button
                onClick={() => navigate(dashboardPath)}
                className="relative rounded-full border border-white/15 bg-white/5 p-2.5 text-ivory-100 transition hover:border-gold-400/60 hover:text-gold-300"
                title="Notifications & Dashboard"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-gold-500 text-[10px] font-bold text-navy-950">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-full border border-gold-400/40 bg-navy-900/90 py-1.5 pl-1.5 pr-3.5 text-left transition hover:border-gold-400"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-gradient text-xs font-bold text-navy-950">
                  {user.full_name.charAt(0).toUpperCase()}
                </div>
                <div className="leading-tight">
                  <p className="max-w-[110px] truncate text-xs font-semibold text-white">
                    {user.full_name.split(' ')[0]}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-gold-300">{user.role}</p>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-gold-300/80" />
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 top-14 w-60 overflow-hidden rounded-2xl border border-gold-300/40 bg-white p-2 text-navy-900 shadow-luxury-lg"
                  >
                    <div className="border-b border-ivory-200 px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-navy-900">{user.full_name}</p>
                      <p className="truncate text-xs text-navy-600">{user.email}</p>
                    </div>
                    <div className="py-1.5">
                      <Link
                        to="/dashboard/customer"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-navy-800 transition hover:bg-ivory-100"
                      >
                        <UserIcon className="h-4 w-4 text-gold-600" />
                        Customer Dashboard
                      </Link>
                      {(user.role === 'organizer' || user.role === 'admin') && (
                        <Link
                          to="/dashboard/organizer"
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-navy-800 transition hover:bg-ivory-100"
                        >
                          <CalendarHeart className="h-4 w-4 text-gold-600" />
                          Organizer Studio
                        </Link>
                      )}
                      {user.role === 'admin' && (
                        <Link
                          to="/dashboard/admin"
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-navy-800 transition hover:bg-ivory-100"
                        >
                          <ShieldCheck className="h-4 w-4 text-gold-600" />
                          Admin Control Room
                        </Link>
                      )}
                      <Link
                        to="/booking"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-navy-800 transition hover:bg-ivory-100"
                      >
                        <LayoutDashboard className="h-4 w-4 text-gold-600" />
                        Plan New Event
                      </Link>
                    </div>
                    <div className="border-t border-ivory-200 pt-1.5">
                      <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-ivory-100 transition hover:text-gold-300"
              >
                Sign In
              </Link>
              <Link to="/booking" className="btn-gold !px-5 !py-2.5 !text-xs uppercase tracking-[0.12em]">
                Book Now
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-xl border border-gold-400/40 bg-navy-900/70 p-2.5 text-gold-300 lg:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-gold-500/20 bg-navy-950 lg:hidden"
          >
            <div className="space-y-1 px-5 py-5">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `block rounded-xl px-4 py-3 text-sm font-semibold tracking-wide ${
                      isActive ? 'bg-gold-500/15 text-gold-300' : 'text-ivory-100 hover:bg-white/5'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="my-3 border-t border-white/10 pt-3">
                {user ? (
                  <>
                    <Link
                      to={dashboardPath}
                      className="block rounded-xl bg-white/5 px-4 py-3 text-sm font-semibold text-gold-200"
                    >
                      Dashboard ({user.role})
                    </Link>
                    {user.role === 'admin' && (
                      <Link
                        to="/dashboard/organizer"
                        className="mt-1 block rounded-xl px-4 py-2.5 text-sm text-ivory-200"
                      >
                        Organizer Studio
                      </Link>
                    )}
                    <button
                      onClick={handleLogout}
                      className="mt-2 w-full rounded-xl border border-rose-400/30 px-4 py-2.5 text-sm font-semibold text-rose-300"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <Link to="/login" className="btn-outline-gold !py-2.5 !text-xs">
                      Sign In
                    </Link>
                    <Link to="/signup" className="btn-gold !py-2.5 !text-xs">
                      Create Account
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
