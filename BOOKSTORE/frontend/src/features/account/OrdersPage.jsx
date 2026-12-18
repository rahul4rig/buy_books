import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { ordersApi } from '../../services/storeApi.js';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { EmptyState } from '../../components/feedback/EmptyState.jsx';

export function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ordersApi
      .myOrders()
      .then(setOrders)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-48 rounded-2xl skeleton-shimmer" />;
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="No orders yet"
        description="Once you purchase physical or digital books, your orders will appear here."
      />
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="font-editorial text-2xl text-slate">My Orders</h1>
      {orders.map((order) => (
        <Link
          key={order.id}
          to={`/account/orders/${order.id}`}
          className="block rounded-2xl border border-slate/10 bg-white p-5 hover:border-violet transition-colors"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-bold text-slate">{order.order_number}</p>
              <p className="text-xs text-slate-muted">
                Placed on {formatDate(order.created_at)} • {order.order_items?.length || 0} item(s)
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge tone={order.payment_status === 'paid' ? 'success' : 'warning'} className="capitalize">
                {order.status}
              </Badge>
              <span className="font-bold text-slate">{formatCurrency(order.total_amount)}</span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
