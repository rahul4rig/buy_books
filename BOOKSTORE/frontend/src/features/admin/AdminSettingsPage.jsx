import { useEffect, useState } from 'react';
import { adminSettingsApi } from '../../services/adminApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Button } from '../../components/ui/Button.jsx';

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminSettingsApi
      .get()
      .then((data) => {
        if (data) setForm(data);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-muted">Loading store settings...</div>;
  if (!form) return <div className="text-sm text-coral">Unable to load store settings from database.</div>;

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await adminSettingsApi.update(form);
      showToast('Store settings saved.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="font-editorial text-3xl text-slate">Store Settings</h1>
      <form onSubmit={handleSave} className="rounded-xl border border-border bg-surface p-6 space-y-4">
        <Input label="Store Name" value={form.store_name} onChange={(e) => setForm({ ...form, store_name: e.target.value })} />
        <Input label="Support Email" type="email" value={form.support_email} onChange={(e) => setForm({ ...form, support_email: e.target.value })} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input label="Shipping Flat Rate (₹)" type="number" value={form.shipping_flat_rate} onChange={(e) => setForm({ ...form, shipping_flat_rate: e.target.value })} />
          <Input label="Free Shipping Over (₹)" type="number" value={form.free_shipping_threshold} onChange={(e) => setForm({ ...form, free_shipping_threshold: e.target.value })} />
          <Input label="Tax %" type="number" value={form.tax_percent} onChange={(e) => setForm({ ...form, tax_percent: e.target.value })} />
        </div>
        <Button type="submit" loading={saving}>Save Settings</Button>
      </form>
    </div>
  );
}
