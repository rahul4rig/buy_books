import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, Tag, MapPin, LocateFixed } from 'lucide-react';
import {
  customersApi,
  couponsApi,
  ordersApi,
  paymentsApi,
} from '../../services/storeApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useStoreSettings } from '../../context/StoreSettingsContext.jsx';
import { formatCurrency, getBookPriceDetails } from '../../utils/format.js';
import { fetchCurrentAddress } from '../../utils/geolocation.js';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const { showToast } = useToast();
  const { settings } = useStoreSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const directItem = location.state?.directItem || null;

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [locating, setLocating] = useState(false);
  const [newAddress, setNewAddress] = useState({
    full_name: user?.fullName || '',
    phone: user?.phone || '',
    address_line1: '',
    address_line2: '',
    landmark: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India',
  });

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const activeOrderRef = useRef(null);
  const idempotencyKeyRef = useRef(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const itemsToCheckout = directItem ? [directItem] : cart.items;
  const hasPhysical = itemsToCheckout.some((item) => item.format === 'physical');

  const estimatedSubtotal = directItem
    ? getBookPriceDetails(directItem.book, directItem.format).finalPrice * directItem.quantity
    : cart.subtotal;

  useEffect(() => {
    customersApi
      .listAddresses()
      .then((list) => {
        setAddresses(list);
        if (list.length > 0) {
          const def = list.find((a) => a.is_default) || list[0];
          setSelectedAddressId(def.id);
        } else {
          setShowNewAddress(true);
        }
      })
      .catch(() => {});
  }, []);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const coupon = await couponsApi.validate(couponCode.trim(), estimatedSubtotal);
      setAppliedCoupon(coupon);
      showToast(`Coupon ${coupon.code} applied!`, 'success');
    } catch (err) {
      setAppliedCoupon(null);
      showToast(err.message, 'error');
    }
  };

  const handlePlaceAndPay = async (e) => {
    e.preventDefault();
    if (itemsToCheckout.length === 0) {
      showToast('No items to checkout.', 'error');
      return;
    }

    try {
      setSubmitting(true);

      let addressIdToUse = selectedAddressId;
      if (hasPhysical && showNewAddress) {
        const saved = await customersApi.createAddress({ ...newAddress, is_default: true });
        addressIdToUse = saved.id;
      }

      const orderPayload = {
        ...(hasPhysical && addressIdToUse ? { address_id: addressIdToUse } : {}),
        ...(appliedCoupon ? { coupon_code: appliedCoupon.code } : {}),
        ...(directItem
          ? {
              direct_items: [
                {
                  book_id: directItem.book_id,
                  format: directItem.format,
                  quantity: directItem.quantity,
                },
              ],
            }
          : {}),
      };

      const order = activeOrderRef.current || (await ordersApi.create(orderPayload));
      activeOrderRef.current = order;
      const rzpData = await paymentsApi.createOrder(order.id, idempotencyKeyRef.current);

      if (typeof window.Razorpay === 'undefined') {
        throw new Error('Razorpay checkout script failed to load. Please refresh the page.');
      }

      const rzp = new window.Razorpay({
        key: rzpData.key_id,
        amount: rzpData.amount,
        currency: rzpData.currency,
        name: settings?.store_name || 'Bookstore',
        description: `Order ${order.order_number}`,
        order_id: rzpData.razorpay_order_id,
        prefill: {
          name: user?.fullName || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: '#6558D3' },
        handler: async (response) => {
          try {
            await paymentsApi.verify({
              order_id: order.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            await refreshCart();
            setConfirmedOrder(order);
            showToast('Payment verified and order confirmed!', 'success');
          } catch (verifyErr) {
            showToast(verifyErr.message, 'error');
          }
        },
      });

      rzp.open();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-slate/10 bg-white p-10 shadow-sm space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-mint text-emerald-800">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="font-editorial text-3xl text-slate">Order Confirmed!</h1>
          <p className="text-sm text-slate-muted">
            Order <span className="font-bold text-slate">{confirmedOrder.order_number}</span> has
            been verified and confirmed. Any digital books are now available in your Digital
            Library.
          </p>
          <div className="flex justify-center gap-3 pt-4">
            <Button onClick={() => navigate(`/account/orders/${confirmedOrder.id}`)}>
              Track Order
            </Button>
            <Button variant="outline" onClick={() => navigate('/account/library')}>
              Open Digital Library
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="font-editorial text-3xl sm:text-4xl text-slate mb-8">Secure Checkout</h1>

      <form onSubmit={handlePlaceAndPay} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {hasPhysical ? (
            <div className="rounded-2xl border border-slate/10 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-violet" /> Delivery Address
                </h2>
                {addresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowNewAddress((prev) => !prev)}
                    className="text-xs font-semibold text-violet hover:underline cursor-pointer"
                  >
                    {showNewAddress ? 'Use saved address' : '+ Add new address'}
                  </button>
                )}
              </div>

              {!showNewAddress && addresses.length > 0 ? (
                <div className="space-y-2.5">
                  {addresses.map((addr) => (
                    <label
                      key={addr.id}
                      className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer ${
                        selectedAddressId === addr.id
                          ? 'border-violet bg-lavender/30'
                          : 'border-slate/15'
                      }`}
                    >
                      <input
                        type="radio"
                        name="address"
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="mt-1 accent-violet"
                      />
                      <div className="text-sm">
                        <p className="font-bold text-slate">
                          {addr.full_name} • {addr.phone}
                        </p>
                        <p className="text-slate-muted">
                          {addr.address_line1}
                          {addr.landmark ? `, Near ${addr.landmark}` : ''}
                          {addr.address_line2 ? `, ${addr.address_line2}` : ''}, {addr.city},{' '}
                          {addr.state} - {addr.postal_code}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-xl border border-border bg-ivory/70 px-3.5 py-2.5">
                    <span className="text-xs text-slate-muted">
                      Auto-fill using your device GPS
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={locating}
                      onClick={async () => {
                        try {
                          setLocating(true);
                          const detected = await fetchCurrentAddress();
                          setNewAddress((prev) => ({ ...prev, ...detected }));
                          showToast(
                            'Location detected! Please verify your address details.',
                            'success'
                          );
                        } catch (err) {
                          showToast(err.message, 'error');
                        } finally {
                          setLocating(false);
                        }
                      }}
                    >
                      <LocateFixed className="w-4 h-4 text-coral" /> Use Current Location
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    required
                    value={newAddress.full_name}
                    onChange={(e) => setNewAddress({ ...newAddress, full_name: e.target.value })}
                  />
                  <Input
                    label="Phone"
                    required
                    value={newAddress.phone}
                    onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                  />
                  <div className="sm:col-span-2">
                    <Input
                      label="Address Line 1"
                      required
                      value={newAddress.address_line1}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, address_line1: e.target.value })
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Landmark (Optional)"
                      placeholder="e.g. Near Metro Station, Opposite Park"
                      value={newAddress.landmark}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, landmark: e.target.value })
                      }
                    />
                  </div>
                  <Input
                    label="City"
                    required
                    value={newAddress.city}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  />
                  <Input
                    label="State"
                    required
                    value={newAddress.state}
                    onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                  />
                  <Input
                    label="Postal Code"
                    required
                    value={newAddress.postal_code}
                    onChange={(e) =>
                      setNewAddress({ ...newAddress, postal_code: e.target.value })
                    }
                  />
                  <Input
                    label="Country"
                    required
                    value={newAddress.country}
                    onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })}
                  />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-mint bg-mint/25 p-5 text-sm text-slate">
              This order contains only <strong>Digital Editions</strong>. No shipping address is
              required—your books will unlock immediately in your Digital Library upon payment.
            </div>
          )}

          {/* Coupon Code */}
          <div className="rounded-2xl border border-slate/10 bg-white p-6 space-y-3">
            <h2 className="text-base font-bold text-slate flex items-center gap-2">
              <Tag className="w-4 h-4 text-coral" /> Have a Coupon?
            </h2>
            <div className="flex gap-2.5">
              <input
                type="text"
                placeholder="Enter promo code"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="flex-1 rounded-xl border border-slate/15 px-3.5 py-2.5 text-sm uppercase"
              />
              <Button type="button" variant="outline" onClick={handleApplyCoupon}>
                Apply
              </Button>
            </div>
            {appliedCoupon && (
              <p className="text-xs font-semibold text-emerald-700">
                Applied {appliedCoupon.code} ({appliedCoupon.discount_value}
                {appliedCoupon.discount_type === 'percentage' ? '%' : '₹'} off)
              </p>
            )}
          </div>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5 rounded-2xl border border-slate/10 bg-white p-6 h-fit space-y-4">
          <h2 className="text-lg font-bold text-slate">Order Summary</h2>
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {itemsToCheckout.map((item, idx) => {
              const book = item.book || {};
              const line = directItem
                ? getBookPriceDetails(book, item.format).finalPrice * item.quantity
                : item.line_total;
              return (
                <div key={item.id || idx} className="flex justify-between text-sm">
                  <div className="min-w-0 pr-3">
                    <p className="font-semibold text-slate truncate">{book.title}</p>
                    <p className="text-xs text-slate-muted capitalize">
                      {item.format} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-bold text-slate shrink-0">{formatCurrency(line)}</span>
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate/10 pt-3 space-y-2 text-sm">
            <div className="flex justify-between text-slate-muted">
              <span>Estimated Subtotal</span>
              <span className="font-semibold text-slate">{formatCurrency(estimatedSubtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-muted">
              <span>Shipping</span>
              <span className="font-semibold text-slate">
                {!hasPhysical
                  ? 'Free'
                  : settings
                    ? estimatedSubtotal >= Number(settings.free_shipping_threshold)
                      ? 'Free'
                      : formatCurrency(settings.shipping_flat_rate)
                    : 'Calculated at checkout'}
              </span>
            </div>
          </div>

          <Button type="submit" size="lg" loading={submitting} className="w-full">
            <Lock className="w-4 h-4" /> Pay Securely with Razorpay
          </Button>
          <p className="text-[11px] text-center text-slate-muted">
            Final order amount is calculated and verified on the server before payment.
          </p>
        </aside>
      </form>
    </div>
  );
}
