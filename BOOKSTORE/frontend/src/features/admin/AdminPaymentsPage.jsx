import { useEffect, useState } from 'react';
import { adminPaymentsApi } from '../../services/adminApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';

export function AdminPaymentsPage() {
  const { showToast } = useToast();
  const [payments, setPayments] = useState([]);

  const load = () => adminPaymentsApi.list().then(setPayments).catch(() => {});
  useEffect(() => { load(); }, []);

  const handleRefund = async (payment) => {
    try {
      await adminPaymentsApi.refund(payment.id, { notes: 'Admin initiated refund' });
      await load();
      showToast('Refund processed via Razorpay.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-editorial text-3xl text-slate">Payments &amp; Refunds</h1>
      <DataTable
        columns={[
          { key: 'order', label: 'Order #', render: (p) => <span className="font-bold">{p.order?.order_number}</span> },
          { key: 'customer', label: 'Customer', render: (p) => p.customer?.email },
          { key: 'razorpay_payment_id', label: 'Razorpay Payment ID', render: (p) => p.razorpay_payment_id || '—' },
          { key: 'amount', label: 'Amount', render: (p) => formatCurrency(p.amount) },
          {
            key: 'status',
            label: 'Status',
            render: (p) => (
              <Badge tone={p.status === 'paid' ? 'success' : p.status === 'refunded' ? 'warning' : 'slate'}>
                {p.status}
              </Badge>
            ),
          },
          { key: 'date', label: 'Date', render: (p) => formatDate(p.created_at) },
          {
            key: 'action',
            label: 'Refund',
            render: (p) =>
              p.status === 'paid' ? (
                <Button size="sm" variant="outline" onClick={() => handleRefund(p)}>
                  Issue Refund
                </Button>
              ) : (
                '—'
              ),
          },
        ]}
        rows={payments}
      />
    </div>
  );
}
