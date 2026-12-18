import { Link } from 'react-router-dom';
import { BookMarked, Mail, ShieldCheck, Truck } from 'lucide-react';
import { useStoreSettings } from '../../context/StoreSettingsContext.jsx';
import { formatCurrency } from '../../utils/format.js';

export function Footer() {
  const { settings } = useStoreSettings();
  const storeName = settings?.store_name || 'Atelier Books';
  const supportEmail = settings?.support_email;
  const freeThreshold = settings?.free_shipping_threshold;

  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-6 sm:gap-8 lg:grid-cols-4">
          <div className="col-span-2 lg:col-span-1 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet text-white">
                <BookMarked className="w-4 h-4" />
              </div>
              <span className="font-editorial text-lg text-slate">{storeName}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-muted leading-relaxed max-w-xs">
              Curated print editions, instant digital books, and interactive sample previews.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate mb-2.5">
              Explore
            </h4>
            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-muted">
              <li><Link to="/books" className="hover:text-violet">All Books</Link></li>
              <li><Link to="/books?sort=popular" className="hover:text-violet">Best Sellers</Link></li>
              <li><Link to="/books?format=digital" className="hover:text-violet">Digital Editions</Link></li>
              <li><Link to="/books?discounted=true" className="hover:text-violet">Special Offers</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate mb-2.5">
              Account
            </h4>
            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-muted">
              <li><Link to="/account/orders" className="hover:text-violet">Track Orders</Link></li>
              <li><Link to="/account/library" className="hover:text-violet">Digital Library</Link></li>
              <li><Link to="/account/addresses" className="hover:text-violet">Saved Addresses</Link></li>
              <li><Link to="/cart" className="hover:text-violet">Shopping Cart</Link></li>
            </ul>
          </div>

          <div className="col-span-2 lg:col-span-1 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate mb-2.5">
              Store Info
            </h4>
            <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-muted">
              <ShieldCheck className="w-4 h-4 text-violet shrink-0" />
              <span>Verified Razorpay Payments</span>
            </div>
            {freeThreshold !== undefined && (
              <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-muted">
                <Truck className="w-4 h-4 text-coral shrink-0" />
                <span>Free shipping above {formatCurrency(freeThreshold)}</span>
              </div>
            )}
            {supportEmail && (
              <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-muted">
                <Mail className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="break-all">{supportEmail}</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-muted">
          <p>© {new Date().getFullYear()} {storeName}. All rights reserved.</p>
          <p>Print &amp; Digital Editions</p>
        </div>
      </div>
    </footer>
  );
}
