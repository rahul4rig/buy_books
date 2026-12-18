import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { wishlistApi } from '../../services/storeApi.js';
import { BookGrid } from '../../components/common/BookGrid.jsx';
import { EmptyState } from '../../components/feedback/EmptyState.jsx';

export function WishlistPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    wishlistApi
      .list()
      .then((list) => setItems(list.map((w) => w.book).filter(Boolean)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="h-48 rounded-2xl skeleton-shimmer" />;

  return (
    <div className="space-y-5">
      <h1 className="font-editorial text-2xl text-slate">Saved Wishlist</h1>
      {items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Tap the heart icon on any book to save it for later."
        />
      ) : (
        <BookGrid books={items} />
      )}
    </div>
  );
}
