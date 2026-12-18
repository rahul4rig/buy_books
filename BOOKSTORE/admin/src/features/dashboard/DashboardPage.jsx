import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingCart,
  Users,
  UserCheck,
  BookOpen,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { analyticsApi } from '../../services/adminApi.js';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { SalesBarChart } from '../../components/charts/SalesBarChart.jsx';
import { Badge } from '../../components/ui/Badge.jsx';

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    analyticsApi
      .dashboard()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-muted">Loading store analytics...</div>;
  if (error) {
    return (
      <div className="rounded-xl border border-coral/30 bg-coral/10 p-4 text-sm text-coral">
        {error}
      </div>
    );
  }

  const s = data?.summary || {};
  const kpis = [
    { label: 'Total Revenue', value: formatCurrency(s.totalRevenue), icon: IndianRupee, tone: 'bg-lavender text-violet' },
    { label: 'Total Orders', value: s.totalOrders ?? 0, icon: ShoppingCart, tone: 'bg-mint/70 text-emerald-800' },
    { label: 'Customers', value: s.totalCustomers ?? 0, icon: Users, tone: 'bg-coral/15 text-coral' },
    { label: 'Logged-In Users', value: s.loggedInUsersCount ?? 0, icon: UserCheck, tone: 'bg-emerald-100 text-emerald-800' },
    { label: 'Total Books', value: s.totalBooks ?? 0, icon: BookOpen, tone: 'bg-lavender text-violet' },
    { label: 'Pending Orders', value: s.pendingOrders ?? 0, icon: Clock, tone: 'bg-amber-100 text-amber-800' },
    { label: 'Low Stock Alerts', value: s.lowStockCount ?? 0, icon: AlertTriangle, tone: 'bg-red-100 text-red-700' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl text-slate">Store Overview</h1>
        <p className="text-sm text-slate-muted">Real-time bookstore metrics and operations.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3.5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="rounded-xl border border-border bg-surface p-4 shadow-xs">
              <div className={`inline-flex h-8 w-8 items-center justify-center rounded-lg mb-2.5 ${kpi.tone}`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-xs font-medium text-slate-muted">{kpi.label}</p>
              <p className="text-lg sm:text-xl font-extrabold text-slate mt-0.5 truncate">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate mb-2">Monthly Revenue</h2>
          <SalesBarChart data={data?.monthlySales || []} />
        </div>

        <div className="lg:col-span-5 rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate">Best-Selling Books</h2>
          {(data?.bestSellingBooks || []).length === 0 ? (
            <p className="text-sm text-slate-muted">No sales recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {data.bestSellingBooks.map((book) => (
                <div key={book.id} className="flex items-center justify-between text-sm border-b border-border/60 pb-2">
                  <div className="min-w-0 pr-3">
                    <p className="font-semibold text-slate truncate">{book.title}</p>
                    <p className="text-xs text-slate-muted">{book.author}</p>
                  </div>
                  <Badge tone="mint">{book.sales_count} sold</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate">Recent Orders</h2>
          {(data?.recentOrders || []).length === 0 ? (
            <p className="text-sm text-slate-muted">No orders placed yet.</p>
          ) : (
            <div className="space-y-3">
              {data.recentOrders.map((order) => (
                <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 text-sm border-b border-border/60 pb-2">
                  <div>
                    <p className="font-semibold text-slate">{order.order_number}</p>
                    <p className="text-xs text-slate-muted">
                      {order.customer?.full_name || order.customer?.email} • {formatDate(order.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={order.payment_status === 'paid' ? 'success' : 'warning'} className="capitalize">
                      {order.status}
                    </Badge>
                    <span className="font-bold text-slate">{formatCurrency(order.total_amount)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate">Low-Stock Alerts</h2>
          {(data?.lowStockAlerts || []).length === 0 ? (
            <p className="text-sm text-slate-muted">All physical books are well-stocked.</p>
          ) : (
            <div className="space-y-3">
              {data.lowStockAlerts.map((item) => (
                <div key={item.book_id} className="flex items-center justify-between text-sm border-b border-border/60 pb-2">
                  <span className="font-semibold text-slate truncate pr-3">{item.book?.title}</span>
                  <Badge tone="danger">{item.stock_quantity} left</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Currently Logged-In Users */}
      <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate">Currently Logged-In Users</h2>
          <Link to="/customers" className="text-xs font-semibold text-violet hover:underline">
            Manage All Users
          </Link>
        </div>
        {(data?.loggedInUsers || []).length === 0 ? (
          <p className="text-sm text-slate-muted">No active user sessions right now.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.loggedInUsers.map((u) => (
              <div key={u.id} className="rounded-lg border border-border bg-ivory/60 p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate truncate">{u.full_name || 'User'}</p>
                  <p className="text-xs text-slate-muted truncate">{u.phone || u.email || '—'}</p>
                  {u.last_login_at && (
                    <p className="text-[11px] text-slate-muted mt-0.5">
                      Logged in {formatDate(u.last_login_at)}
                    </p>
                  )}
                </div>
                <Badge tone="success" className="capitalize shrink-0">
                  {u.role}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
