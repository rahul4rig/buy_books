import { Link } from 'react-router-dom';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { formatCurrency } from '../../utils/format.js';
import { Button } from '../../components/ui/Button.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { EmptyState } from '../../components/feedback/EmptyState.jsx';

export function CartPage() {
  const { cart, updateQuantity, removeItem, clearCart } = useCart();

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          icon={ShoppingBag}
          title="Your shopping cart is empty"
          description="Browse our curated print and digital collection to add books."
          action={
            <Link to="/books">
              <Button>Explore Marketplace</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-editorial text-3xl sm:text-4xl text-slate">Shopping Cart</h1>
        <Button variant="ghost" size="sm" onClick={clearCart}>
          Clear Cart
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => {
            const book = item.book || {};
            return (
              <div
                key={item.id}
                className="flex gap-4 rounded-2xl border border-slate/10 bg-white p-4 shadow-xs"
              >
                <img
                  src={book.cover_url || ''}
                  alt={book.title}
                  className="h-28 w-20 shrink-0 rounded-xl object-cover bg-ivory-dark"
                />
                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/books/${book.slug || book.id}`}
                        className="text-base font-bold text-slate hover:text-violet"
                      >
                        {book.title}
                      </Link>
                      <p className="text-sm text-slate-muted">{book.author}</p>
                      <Badge tone={item.format === 'digital' ? 'mint' : 'lavender'} className="mt-1.5 capitalize">
                        {item.format}
                      </Badge>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-slate-muted hover:text-coral cursor-pointer"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-3">
                    {item.format === 'physical' ? (
                      <div className="flex items-center rounded-xl border border-slate/15">
                        <button
                          type="button"
                          onClick={() =>
                            item.quantity > 1
                              ? updateQuantity(item.id, item.quantity - 1)
                              : removeItem(item.id)
                          }
                          className="p-2 text-slate hover:text-violet cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="px-3 text-sm font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="p-2 text-slate hover:text-violet cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-muted">Single-user digital license</span>
                    )}
                    <span className="text-lg font-bold text-slate">
                      {formatCurrency(item.line_total)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="lg:col-span-4 rounded-2xl border border-slate/10 bg-white p-6 h-fit space-y-4">
          <h2 className="text-lg font-bold text-slate">Order Summary</h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-slate-muted">
              <span>Subtotal</span>
              <span className="font-semibold text-slate">{formatCurrency(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-muted">
              <span>Product Discounts</span>
              <span className="font-semibold text-emerald-700">
                -{formatCurrency(cart.itemDiscountTotal)}
              </span>
            </div>
            <div className="flex justify-between text-slate-muted">
              <span>Shipping</span>
              <span className="font-semibold text-slate">
                {cart.shippingAmount === 0 ? 'Free' : formatCurrency(cart.shippingAmount)}
              </span>
            </div>
            <div className="border-t border-slate/10 pt-3 flex justify-between text-base font-bold text-slate">
              <span>Total</span>
              <span>{formatCurrency(cart.totalAmount)}</span>
            </div>
          </div>

          <Link to="/checkout" className="block">
            <Button size="lg" className="w-full">
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </aside>
      </div>
    </div>
  );
}
