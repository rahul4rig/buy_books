import { useState } from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  LayoutDashboard,
  BookOpen,
  FolderTree,
  Boxes,
  ShoppingCart,
  Users,
  CreditCard,
  Percent,
  FileText,
  MessageSquare,
  BarChart3,
  Settings,
  LogOut,
  BookMarked,
  Menu,
  X,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    title: 'Catalog',
    items: [
      { to: '/admin/products', label: 'Products (Books)', icon: BookOpen },
      { to: '/admin/digital-books', label: 'Digital Books', icon: FileText },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree },
      { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
    ],
  },
  {
    title: 'Sales & Customers',
    items: [
      { to: '/admin/orders', label: 'Orders & Shipments', icon: ShoppingCart },
      { to: '/admin/users', label: 'Users', icon: Users },
      { to: '/admin/payments', label: 'Payments', icon: CreditCard },
      { to: '/admin/discounts', label: 'Discounts', icon: Percent },
      { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
    ],
  },
  {
    title: 'Configuration',
    items: [{ to: '/admin/settings', label: 'Store Settings', icon: Settings }],
  },
];

function SidebarContent({ onNavigate, onCloseMobile, layoutPrefix = 'desktop' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const displayName = user?.fullName || 'Store Admin';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <aside className="w-64 shrink-0 border-r border-border bg-surface flex flex-col h-full">
      <div className="h-16 px-4 border-b border-border flex items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet text-white shadow-xs">
            <BookMarked className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="font-editorial text-base text-slate block leading-tight truncate">
              Bookstore Admin
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-muted">
              Operations
            </span>
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden rounded-lg p-1.5 text-slate-muted hover:bg-ivory cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto no-scrollbar">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-muted/80">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.end}
                    onClick={onNavigate}
                    className="block rounded-xl focus:outline-none"
                  >
                    {({ isActive }) => (
                      <motion.div
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                        className={`relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors ${
                          isActive
                            ? 'text-white'
                            : 'text-slate-muted hover:bg-ivory hover:text-slate'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId={`admin-nav-pill-${layoutPrefix}`}
                            transition={
                              prefersReducedMotion
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 420, damping: 32 }
                            }
                            className="absolute inset-0 rounded-xl bg-violet shadow-xs"
                          />
                        )}
                        <Icon className="relative z-10 w-4 h-4 shrink-0" />
                        <span className="relative z-10 truncate">{link.label}</span>
                      </motion.div>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3 space-y-2.5 shrink-0 bg-surface">
        <Link
          to="/"
          className="flex h-8 w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-ivory px-3 text-xs font-semibold text-slate hover:border-violet hover:text-violet transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> View Storefront
        </Link>

        <div className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-ivory/60 px-2.5 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lavender text-xs font-bold text-violet">
            {initial}
          </div>
          <div className="min-w-0 flex-1 text-xs">
            <p className="font-bold text-slate truncate">{displayName}</p>
            <p className="text-[11px] text-slate-muted truncate">{user?.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex h-8 w-full items-center justify-center gap-2 rounded-xl border border-border bg-ivory px-3 text-xs font-semibold text-coral hover:bg-coral/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>
    </aside>
  );
}

export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="flex min-h-screen bg-ivory text-slate">
      <div className="hidden lg:block sticky top-0 h-screen">
        <SidebarContent layoutPrefix="desktop" />
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-slate/45 backdrop-blur-xs"
            />
            <motion.div
              initial={prefersReducedMotion ? false : { x: -264 }}
              animate={{ x: 0 }}
              exit={{ x: -264 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative z-10 h-full"
            >
              <SidebarContent
                layoutPrefix="mobile"
                onNavigate={() => setMobileOpen(false)}
                onCloseMobile={() => setMobileOpen(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface/95 backdrop-blur-md px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet text-white">
              <BookMarked className="w-4 h-4" />
            </div>
            <span className="font-editorial text-base text-slate">Bookstore Admin</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-ivory text-slate cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="w-4 h-4" />
          </button>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
