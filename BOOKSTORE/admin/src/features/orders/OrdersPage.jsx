import { useEffect, useState } from 'react';
import { ordersApi } from '../../services/adminApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Button } from '../../components/ui/Button.jsx';

export function OrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [shipmentForm, setShipmentForm] = useState({
    carrier: '',
    tracking_number: '',
    tracking_url: '',
    status: 'shipped',
  });

  const load = () =>
    ordersApi.list(statusFilter ? { status: statusFilter } : {}).then(setOrders).catch(() => {});

  useEffect(() => { load(); }, [statusFilter]);

  const handleStatusChange = async (orderId, status) => {
    await ordersApi.updateStatus(orderId, status);
    await load();
    showToast(`Order marked ${status}.`, 'success');
  };

  const handleShipmentSave = async (e) => {
    e.preventDefault();
    try {
      await ordersApi.updateShipment(selectedOrder.id, shipmentForm);
      setSelectedOrder(null);
      await load();
      showToast('Shipment tracking updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-editorial text-3xl text-slate">Orders &amp; Shipments</h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate/15 bg-white px-3.5 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <DataTable
        columns={[
          { key: 'order_number', label: 'Order #', render: (o) => <span className="font-bold">{o.order_number}</span> },
          { key: 'customer', label: 'Customer', render: (o) => o.customer?.full_name || o.customer?.email },
          { key: 'total', label: 'Total', render: (o) => formatCurrency(o.total_amount) },
          {
            key: 'payment',
            label: 'Payment',
            render: (o) => <Badge tone={o.payment_status === 'paid' ? 'success' : 'warning'}>{o.payment_status}</Badge>,
          },
          {
            key: 'status',
            label: 'Order Status',
            render: (o) => (
              <select
                value={o.status}
                onChange={(e) => handleStatusChange(o.id, e.target.value)}
                className="rounded-lg border border-slate/15 bg-ivory px-2.5 py-1 text-xs font-semibold capitalize"
              >
                {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            ),
          },
          { key: 'date', label: 'Date', render: (o) => formatDate(o.created_at) },
          {
            key: 'ship',
            label: 'Shipment',
            render: (o) => (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const ship = Array.isArray(o.shipments) ? o.shipments[0] : o.shipments;
                  setShipmentForm({
                    carrier: ship?.carrier || '',
                    tracking_number: ship?.tracking_number || '',
                    tracking_url: ship?.tracking_url || '',
                    status: ship?.status || 'shipped',
                  });
                  setSelectedOrder(o);
                }}
              >
                Manage Tracking
              </Button>
            ),
          },
        ]}
        rows={orders}
      />

      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Shipment for ${selectedOrder?.order_number}`}
      >
        <form onSubmit={handleShipmentSave} className="space-y-4">
          <Input label="Carrier" value={shipmentForm.carrier} onChange={(e) => setShipmentForm({ ...shipmentForm, carrier: e.target.value })} />
          <Input label="Tracking Number" value={shipmentForm.tracking_number} onChange={(e) => setShipmentForm({ ...shipmentForm, tracking_number: e.target.value })} />
          <Input label="Tracking URL" value={shipmentForm.tracking_url} onChange={(e) => setShipmentForm({ ...shipmentForm, tracking_url: e.target.value })} />
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted mb-1.5">Shipment Status</label>
            <select
              value={shipmentForm.status}
              onChange={(e) => setShipmentForm({ ...shipmentForm, status: e.target.value })}
              className="w-full rounded-xl border border-slate/15 bg-white px-3.5 py-2.5 text-sm"
            >
              {['pending', 'packed', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <Button type="submit" className="w-full">Save Shipment Tracking</Button>
        </form>
      </Modal>
    </div>
  );
}
