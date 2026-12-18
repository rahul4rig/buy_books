import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { couponsApi } from '../../services/adminApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';

export function DiscountsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({
    code: '',
    discount_type: 'percentage',
    discount_value: 10,
    min_order_amount: 0,
  });

  const load = () => couponsApi.list().then(setCoupons).catch(() => {});
  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await couponsApi.create(form);
      setForm({ code: '', discount_type: 'percentage', discount_value: 10, min_order_amount: 0 });
      await load();
      showToast('Coupon created.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    await couponsApi.remove(id);
    await load();
    showToast('Coupon deleted.', 'info');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-editorial text-3xl text-slate">Discounts &amp; Coupons</h1>

      <form onSubmit={handleCreate} className="rounded-2xl border border-slate/10 bg-white p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
        <Input label="Code" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="READ20" />
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted mb-1.5">Type</label>
          <select
            value={form.discount_type}
            onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
            className="w-full rounded-xl border border-slate/15 bg-white px-3 py-2.5 text-sm"
          >
            <option value="percentage">Percentage</option>
            <option value="fixed">Fixed (₹)</option>
          </select>
        </div>
        <Input label="Value" type="number" required value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} />
        <Input label="Min Order (₹)" type="number" value={form.min_order_amount} onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })} />
        <Button type="submit">Create Coupon</Button>
      </form>

      <DataTable
        columns={[
          { key: 'code', label: 'Code', render: (c) => <Badge tone="lavender">{c.code}</Badge> },
          { key: 'discount', label: 'Discount', render: (c) => `${c.discount_value}${c.discount_type === 'percentage' ? '%' : ' ₹'}` },
          { key: 'min_order_amount', label: 'Min Order (₹)' },
          { key: 'used_count', label: 'Used Count' },
          {
            key: 'status',
            label: 'Status',
            render: (c) => <Badge tone={c.is_active ? 'success' : 'warning'}>{c.is_active ? 'Active' : 'Inactive'}</Badge>,
          },
          {
            key: 'actions',
            label: 'Delete',
            render: (c) => (
              <button type="button" onClick={() => handleDelete(c.id)} className="text-coral cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            ),
          },
        ]}
        rows={coupons}
      />
    </div>
  );
}
