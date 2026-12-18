import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Truck, ArrowLeft } from 'lucide-react';
import { ordersApi, shipmentsApi } from '../../services/storeApi.js';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export function OrderDetailsPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [order, setOrder] = useState(null);
  const [shipment, setShipment] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const data = await ordersApi.getOne(id);
      setOrder(data);
      const ship = await shipmentsApi.getByOrder(id).catch(() => null);
      setShipment(ship);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleCancel = async () => {
    try {
      await ordersApi.cancel(id);
      showToast('Order cancelled.', 'info');
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <div className="h-64 rounded-2xl skeleton-shimmer" />;
  if (!order) return null;

  return (
    <div className="space-y-6">
      <Link to="/account/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet">
        <ArrowLeft className="w-4 h-4" /> Back to Orders
      </Link>

      <div className="rounded-2xl border border-slate/10 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate/10 pb-4">
          <div>
            <h1 className="font-editorial text-2xl text-slate">{order.order_number}</h1>
            <p className="text-xs text-slate-muted">Placed on {formatDate(order.created_at)}</p>
          </div>
          <div className="flex items-center gap-3">
            <Badge tone="lavender" className="capitalize">{order.status}</Badge>
            <Badge tone={order.payment_status === 'paid' ? 'success' : 'warning'} className="capitalize">
              Payment: {order.payment_status}
            </Badge>
            {['pending', 'confirmed'].includes(order.status) && (
              <Button variant="outline" size="sm" onClick={handleCancel}>
                Cancel Order
              </Button>
            )}
          </div>
        </div>

        {/* Shipment Tracking */}
        {shipment && (
          <div className="rounded-xl bg-ivory p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate">
              <Truck className="w-4 h-4 text-violet" /> Shipment Status:{' '}
              <span className="capitalize text-violet">{shipment.status.replace(/_/g, ' ')}</span>
            </div>
            {shipment.tracking_number && (
              <p className="text-xs text-slate-muted">
                Carrier: {shipment.carrier || 'Standard'} • Tracking #: {shipment.tracking_number}
              </p>
            )}
            {shipment.tracking_url && (
              <a
                href={shipment.tracking_url}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-violet underline"
              >
                Track Package
              </a>
            )}
          </div>
        )}

        {/* Items */}
        <div className="space-y-3">
          {(order.order_items || []).map((item) => (
            <div key={item.id} className="flex items-center justify-between text-sm border-b border-slate/5 pb-2">
              <div>
                <p className="font-bold text-slate">{item.title_snapshot}</p>
                <p className="text-xs text-slate-muted capitalize">
                  {item.format} × {item.quantity}
                </p>
              </div>
              <span className="font-bold text-slate">{formatCurrency(item.line_total)}</span>
            </div>
          ))}
        </div>

        <div className="border-t border-slate/10 pt-3 space-y-1 text-sm max-w-xs ml-auto">
          <div className="flex justify-between text-slate-muted">
            <span>Subtotal</span>
            <span>{formatCurrency(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-slate-muted">
            <span>Discount</span>
            <span>-{formatCurrency(order.discount_amount)}</span>
          </div>
          <div className="flex justify-between text-slate-muted">
            <span>Shipping</span>
            <span>{formatCurrency(order.shipping_amount)}</span>
          </div>
          <div className="flex justify-between font-bold text-slate text-base pt-1">
            <span>Total</span>
            <span>{formatCurrency(order.total_amount)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
