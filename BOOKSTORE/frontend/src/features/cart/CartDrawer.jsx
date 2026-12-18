import { Link } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react';
import { Drawer } from '../../components/ui/Drawer.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { formatCurrency } from '../../utils/format.js';

export function CartDrawer() {
  const { cart, drawerOpen, setDrawerOpen, updateQuantity, removeItem } = useCart();

  return (
    <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Your Reading Bag">
      <div className="flex h-full flex-col">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-lavender text-violet">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <p className="font-bold text-slate mb-1">Your bag is empty</p>
              <p className="text-sm text-slate-muted mb-5">
                Discover curated fiction, design, and technical books.
              </p>
              <Link to="/books" onClick={() => setDrawerOpen(false)}>
                <Button>Browse Marketplace</Button>
              </Link>
            </div>
          ) : (
            cart.items.map((item) => {
              const book = item.book || {};
              return (
                <div
                  key={item.id}
                  className="flex gap-3.5 rounded-2xl border border-slate/10 bg-white p-3"
                >
                  <img
                    src={book.cover_url || ''}
                    alt={book.title}
                    className="h-20 w-14 shrink-0 rounded-lg object-cover bg-ivory-dark"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/books/${book.slug || book.id}`}
                        onClick={() => setDrawerOpen(false)}
                        className="text-sm font-bold text-slate truncate hover:text-violet"
                      >
                        {book.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-slate-muted hover:text-coral cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-muted truncate mb-1.5">{book.author}</p>
                    <div className="flex items-center justify-between">
                      <Badge tone={item.format === 'digital' ? 'mint' : 'lavender'} className="capitalize">
                        {item.format}
                      </Badge>
                      <div className="flex items-center gap-2">
                        {item.format === 'physical' && (
                          <div className="flex items-center rounded-lg border border-slate/15">
                            <button
                              type="button"
                              onClick={() =>
                                item.quantity > 1
                                  ? updateQuantity(item.id, item.quantity - 1)
                                  : removeItem(item.id)
                              }
                              className="p-1 text-slate hover:text-violet cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-semibold">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="p-1 text-slate hover:text-violet cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                        <span className="text-sm font-bold text-slate">
                          {formatCurrency(item.line_total)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="border-t border-slate/10 bg-white p-5 space-y-3">
            <div className="flex justify-between text-sm text-slate-muted">
              <span>Subtotal</span>
              <span className="font-semibold text-slate">{formatCurrency(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm text-slate-muted">
              <span>Shipping</span>
              <span className="font-semibold text-slate">
                {cart.shippingAmount === 0 ? 'Free' : formatCurrency(cart.shippingAmount)}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-slate border-t border-slate/10 pt-2">
              <span>Total</span>
              <span>{formatCurrency(cart.totalAmount)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link to="/cart" onClick={() => setDrawerOpen(false)}>
                <Button variant="outline" className="w-full">
                  View Cart
                </Button>
              </Link>
              <Link to="/checkout" onClick={() => setDrawerOpen(false)}>
                <Button className="w-full">
                  Checkout <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </Drawer>
  );
}
