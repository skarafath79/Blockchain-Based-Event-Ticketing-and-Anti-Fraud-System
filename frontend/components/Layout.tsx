import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Blocks,
  CalendarDays,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  QrCode,
  Receipt,
  Settings,
  ShieldCheck,
  Ticket,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../../shared/types';

export function PublicNavbar() {
  const { firebaseUser, effectiveRole } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    effectiveRole === 'admin'
      ? '/admin/dashboard'
      : effectiveRole === 'staff'
        ? '/staff/dashboard'
        : '/user/dashboard';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060914]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
        <Link
          to="/"
          className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          BlockTicket
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
          <Link to="/" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Home
          </Link>
          <Link
            to="/events"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Events
          </Link>
          <a
            href="/#how-it-works"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            About
          </a>
          {firebaseUser ? (
            <Link
              to={dashboardPath}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Dashboard
            </Link>
          ) : (
            <Link
              to="/login"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Login
            </Link>
          )}
        </nav>

        <div className="hidden md:flex items-center shrink-0">
          <Link
            to={firebaseUser ? dashboardPath : '/register'}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition-colors whitespace-nowrap shrink-0"
          >
            {firebaseUser ? 'Open Console' : 'Get Started'}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden rounded-lg border border-slate-800 p-2 text-slate-300 hover:text-white"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-[#080d1d] px-6 py-4 flex flex-col gap-3 text-sm">
          <Link to="/" onClick={() => setMobileOpen(false)} className="py-1.5 text-slate-200">
            Home
          </Link>
          <Link to="/events" onClick={() => setMobileOpen(false)} className="py-1.5 text-slate-200">
            Events
          </Link>
          <a
            href="/#how-it-works"
            onClick={() => setMobileOpen(false)}
            className="py-1.5 text-slate-200"
          >
            About
          </a>
          {firebaseUser ? (
            <Link
              to={dashboardPath}
              onClick={() => setMobileOpen(false)}
              className="mt-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-center font-medium text-white"
            >
              Open Console
            </Link>
          ) : (
            <div className="flex flex-col gap-2 pt-2 border-t border-slate-800">
              <Link to="/login" onClick={() => setMobileOpen(false)} className="py-1.5 text-slate-200">
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg bg-indigo-600 px-4 py-2.5 text-center font-medium text-white"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#050811] py-12 px-6">
      <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <p className="font-display text-lg font-semibold text-white">BlockTicket</p>
          <p className="mt-1 text-sm text-slate-400">
            Blockchain-backed event ticketing and anti-fraud verification platform.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-400">
          <Link to="/events" className="hover:text-white transition-colors">
            Explore Events
          </Link>
          <Link to="/login" className="hover:text-white transition-colors">
            Sign In
          </Link>
          <Link to="/register" className="hover:text-white transition-colors">
            Register
          </Link>
          <span className="text-slate-600">© {new Date().getFullYear()} BlockTicket</span>
        </div>
      </div>
    </footer>
  );
}

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Events', to: '/admin/events', icon: CalendarDays },
  { label: 'Create Event', to: '/admin/events/create', icon: PlusCircle },
  { label: 'Bookings', to: '/admin/bookings', icon: Receipt },
  { label: 'Tickets', to: '/admin/tickets', icon: Ticket },
  { label: 'QR Scanner', to: '/admin/scanner', icon: QrCode },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
  { label: 'Blockchain Records', to: '/admin/blockchain', icon: Blocks },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

const CUSTOMER_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/user/dashboard', icon: LayoutDashboard },
  { label: 'Explore Events', to: '/events', icon: CalendarDays },
  { label: 'My Bookings', to: '/user/bookings', icon: Receipt },
  { label: 'My Tickets', to: '/user/tickets', icon: Ticket },
  { label: 'Payment History', to: '/user/payments', icon: ShieldCheck },
  { label: 'Profile', to: '/user/profile', icon: UserIcon },
];

const STAFF_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/staff/dashboard', icon: LayoutDashboard },
  { label: 'QR Scanner', to: '/staff/scanner', icon: QrCode },
  { label: 'Scan History', to: '/staff/history', icon: History },
];

export function DashboardShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { profile, effectiveRole, setPreviewRole, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const navItems =
    effectiveRole === 'admin'
      ? ADMIN_NAV
      : effectiveRole === 'staff'
        ? STAFF_NAV
        : CUSTOMER_NAV;

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleRolePreviewChange = (nextRole: UserRole) => {
    setPreviewRole(nextRole === 'admin' ? null : nextRole);
    if (nextRole === 'admin') navigate('/admin/dashboard');
    else if (nextRole === 'staff') navigate('/staff/dashboard');
    else navigate('/user/dashboard');
  };

  const roleLabel =
    effectiveRole === 'admin'
      ? 'Admin Console'
      : effectiveRole === 'staff'
        ? 'Gate Staff'
        : 'Customer Portal';

  return (
    <div className="min-h-screen bg-[#060914] text-slate-100 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-800/90 bg-[#080d1d] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800/80">
          <Link to="/" className="font-display text-xl font-bold tracking-tight text-white">
            BlockTicket
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-slate-800/60">
          <p className="text-xs font-medium text-slate-400">{roleLabel}</p>
          <p className="text-sm font-semibold text-white truncate mt-0.5">
            {profile?.fullName || 'Account'}
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/80">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#060914]/90 backdrop-blur-md px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-slate-800 p-2 text-slate-300 hover:text-white"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-semibold text-white truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-400 truncate hidden sm:block">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {profile?.role === 'admin' && (
              <div className="flex items-center gap-1 rounded-lg bg-[#0d1428] border border-slate-800 p-1">
                {(['admin', 'staff', 'customer'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRolePreviewChange(r)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                      effectiveRole === r
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}

            {location.pathname !== '/events' && (
              <Link
                to="/events"
                className="hidden sm:inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Browse Events
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
