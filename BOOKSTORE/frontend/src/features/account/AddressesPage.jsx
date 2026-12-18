import { useEffect, useState } from 'react';
import { Trash2, MapPin, LocateFixed } from 'lucide-react';
import { customersApi } from '../../services/storeApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { fetchCurrentAddress } from '../../utils/geolocation.js';
import { Input } from '../../components/ui/Input.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge } from '../../components/ui/Badge.jsx';

export function AddressesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [addresses, setAddresses] = useState([]);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: user?.fullName || '',
    phone: user?.phone || '',
    address_line1: '',
    landmark: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India',
    is_default: false,
  });

  const load = () => customersApi.listAddresses().then(setAddresses).catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await customersApi.createAddress(form);
      setForm({
        full_name: user?.fullName || '',
        phone: user?.phone || '',
        address_line1: '',
        landmark: '',
        city: '',
        state: '',
        postal_code: '',
        country: 'India',
        is_default: false,
      });
      await load();
      showToast('Address added.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    await customersApi.deleteAddress(id);
    await load();
    showToast('Address removed.', 'info');
  };

  const handleUseCurrentLocation = async () => {
    try {
      setLocating(true);
      const detected = await fetchCurrentAddress();
      setForm((prev) => ({
        ...prev,
        ...detected,
      }));
      showToast('Location detected! Please verify your address details.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h1 className="font-editorial text-2xl text-slate">Saved Addresses</h1>
            <p className="text-xs text-slate-muted mt-0.5">
              Manage your delivery locations for physical book orders.
            </p>
          </div>
          {addresses.length > 0 && (
            <Badge tone="lavender">{addresses.length} saved</Badge>
          )}
        </div>

        {addresses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-ivory/60 px-4 py-6 text-center">
            <MapPin className="w-6 h-6 text-coral mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate">No saved addresses yet</p>
            <p className="text-xs text-slate-muted mt-1">
              Add a delivery address below or use your current GPS location.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="rounded-xl border border-border bg-ivory/40 p-4 flex justify-between gap-3"
              >
                <div className="text-sm space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <MapPin className="w-4 h-4 text-coral shrink-0" />
                    <span className="font-bold text-slate">{addr.full_name}</span>
                    {addr.is_default && <Badge tone="mint">Default</Badge>}
                  </div>
                  <p className="text-slate-muted">{addr.address_line1}</p>
                  {addr.landmark && (
                    <p className="text-xs text-slate-muted">Landmark: {addr.landmark}</p>
                  )}
                  <p className="text-slate-muted">
                    {addr.city}, {addr.state} - {addr.postal_code}
                  </p>
                  <p className="text-xs text-slate-muted">Phone: {addr.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(addr.id)}
                  aria-label="Delete address"
                  className="text-slate-muted hover:text-coral h-fit p-1 rounded-lg hover:bg-coral/10 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate">Add New Address</h2>
            <p className="text-xs text-slate-muted">
              Enter your street details or auto-fill with GPS.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={locating}
            onClick={handleUseCurrentLocation}
          >
            <LocateFixed className="w-4 h-4 text-coral" /> Use Current Location
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full Name"
            placeholder="Recipient full name"
            required
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
          <Input
            label="Phone"
            placeholder="10-digit mobile number"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <div className="sm:col-span-2">
            <Input
              label="Flat / House No., Building, Street, Area"
              placeholder="House/Flat no., street, locality"
              required
              value={form.address_line1}
              onChange={(e) => setForm({ ...form, address_line1: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <Input
              label="Landmark (Optional)"
              placeholder="e.g. Near Metro Station, Opposite City Park"
              value={form.landmark}
              onChange={(e) => setForm({ ...form, landmark: e.target.value })}
            />
          </div>
          <Input
            label="City"
            required
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
          <Input
            label="State"
            required
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
          />
          <Input
            label="Postal Code"
            required
            value={form.postal_code}
            onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
          />
          <Input
            label="Country"
            required
            value={form.country}
            onChange={(e) => setForm({ ...form, country: e.target.value })}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
          <label className="flex items-center gap-2 text-sm text-slate cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_default}
              onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
              className="accent-violet h-4 w-4 rounded"
            />
            Set as default delivery address
          </label>
          <Button type="submit" loading={saving}>
            Save Address
          </Button>
        </div>
      </form>
    </div>
  );
}
