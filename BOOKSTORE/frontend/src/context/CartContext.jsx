import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartApi, wishlistApi } from '../services/storeApi.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const CartContext = createContext(null);

const EMPTY_CART = {
  items: [],
  subtotal: 0,
  itemDiscountTotal: 0,
  couponDiscount: 0,
  shippingAmount: 0,
  totalAmount: 0,
  hasPhysicalItem: false,
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState(EMPTY_CART);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      setWishlistIds(new Set());
      return;
    }
    try {
      setLoading(true);
      const [cartData, wishlistData] = await Promise.all([cartApi.get(), wishlistApi.list()]);
      setCart(cartData);
      setWishlistIds(new Set((wishlistData || []).map((w) => w.book?.id || w.book_id)));
    } catch {
      // Keep existing state on transient error
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (bookId, format = 'physical', quantity = 1) => {
    if (!isAuthenticated) {
      showToast('Please sign in to add books to your cart.', 'error');
      return false;
    }
    const updated = await cartApi.addItem({ book_id: bookId, format, quantity });
    setCart(updated);
    setDrawerOpen(true);
    showToast('Added to your reading bag.', 'success');
    return true;
  };

  const updateQuantity = async (itemId, quantity) => {
    const updated = await cartApi.updateItem(itemId, quantity);
    setCart(updated);
  };

  const removeItem = async (itemId) => {
    const updated = await cartApi.removeItem(itemId);
    setCart(updated);
    showToast('Removed from cart.', 'info');
  };

  const clearCart = async () => {
    const updated = await cartApi.clear();
    setCart(updated);
  };

  const toggleWishlist = async (bookId) => {
    if (!isAuthenticated) {
      showToast('Please sign in to save books to your wishlist.', 'error');
      return;
    }
    if (wishlistIds.has(bookId)) {
      await wishlistApi.remove(bookId);
      setWishlistIds((prev) => {
        const next = new Set(prev);
        next.delete(bookId);
        return next;
      });
      showToast('Removed from wishlist.', 'info');
    } else {
      await wishlistApi.add(bookId);
      setWishlistIds((prev) => new Set(prev).add(bookId));
      showToast('Saved to wishlist.', 'success');
    }
  };

  const itemCount = cart.items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        wishlistIds,
        drawerOpen,
        setDrawerOpen,
        loading,
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        toggleWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
