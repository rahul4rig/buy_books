import { NavLink } from 'react-router-dom';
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
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext.jsx';

const LINKS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/products', label: 'Products (Books)', icon: BookOpen },
  { to: '/categories', label: 'Categories', icon: FolderTree },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/orders', label: 'Orders & Shipments', icon: ShoppingCart },
  { to: '/customers', label: 'Users', icon: Users },
  { to: '/payments', label: 'Payments', icon: CreditCard },
  { to: '/discounts', label: 'Discounts', icon: Percent },
  { to: '/digital-books', label: 'Digital Books', icon: FileText },
  { to: '/reviews', label: 'Reviews', icon: MessageSquare },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Store Settings', icon: Settings },
];

export function AdminSidebar({ onNavigate, onCloseMobile }) {
  const { admin, logout } = useAdminAuth();

  return (
    <aside className="w-64 shrink-0 border-r border-border bg-surface flex flex-col h-full min-h-screen">
      <div className="h-14 px-4 border-b border-border flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet text-white">
            <BookMarked className="w-4 h-4" />
          </div>
          <div>
            <span className="font-editorial text-base text-slate block leading-none">
              Bookstore Admin
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-muted">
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

      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {LINKS.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-violet text-white shadow-xs'
                    : 'text-slate-muted hover:bg-ivory hover:text-slate'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {link.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-border p-3.5 space-y-2.5">
        <div className="text-xs">
          <p className="font-bold text-slate truncate">{admin?.fullName || 'Admin'}</p>
          <p className="text-slate-muted truncate">{admin?.email}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="flex h-8 w-full items-center justify-center gap-2 rounded-lg border border-border bg-ivory px-3 text-xs font-semibold text-coral hover:bg-coral/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>
    </aside>
  );
}
