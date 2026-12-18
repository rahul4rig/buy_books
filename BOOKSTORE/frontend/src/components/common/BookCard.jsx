import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Heart, ShoppingBag, Eye, Star, BookOpen } from 'lucide-react';
import { getBookPriceDetails } from '../../utils/format.js';
import { useCart } from '../../context/CartContext.jsx';
import { PriceDisplay } from './PriceDisplay.jsx';
import { Badge } from '../ui/Badge.jsx';

export function BookCard({ book, onQuickPreview }) {
  const { addToCart, toggleWishlist, wishlistIds } = useCart();
  const isWishlisted = wishlistIds.has(book.id);
  const defaultFormat = book.format === 'digital' ? 'digital' : 'physical';
  const price = getBookPriceDetails(book, defaultFormat);
  const outOfStock = book.format === 'physical' && (book.available_stock ?? 0) <= 0;

  return (
    <motion.article
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      className="group flex flex-col rounded-xl border border-border bg-surface p-2.5 sm:p-3 shadow-xs hover:border-violet/40 hover:shadow-md transition-all"
    >
      <div className="relative mb-2.5 aspect-[3/4] overflow-hidden rounded-lg bg-ivory-dark">
        <Link to={`/books/${book.slug || book.id}`} className="block h-full w-full">
          {book.cover_url ? (
            <img
              src={book.cover_url}
              alt={book.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-lavender/70 to-mint/40">
              <BookOpen className="w-8 h-8 text-violet mb-2" />
              <span className="font-editorial text-sm text-slate line-clamp-2">{book.title}</span>
            </div>
          )}
        </Link>

        <div className="absolute left-2 top-2">
          <Badge tone="lavender" className="capitalize text-[10px] sm:text-xs">
            {book.format === 'both' ? 'Print & PDF' : book.format}
          </Badge>
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(book.id)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute right-2 top-2 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border shadow-xs transition-colors cursor-pointer ${
            isWishlisted
              ? 'border-coral/30 bg-coral text-white'
              : 'border-border bg-surface/95 text-slate-muted hover:text-coral'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {book.preview && onQuickPreview && (
          <button
            type="button"
            onClick={() => onQuickPreview(book)}
            className="hidden sm:flex absolute bottom-2 left-2 right-2 h-8 items-center justify-center gap-1.5 rounded-lg bg-slate/90 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" /> Quick Preview
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col">
        <Link
          to={`/books/${book.slug || book.id}`}
          className="text-xs sm:text-sm font-bold text-slate line-clamp-1 hover:text-violet transition-colors"
        >
          {book.title}
        </Link>
        <p className="text-[11px] sm:text-xs text-slate-muted mb-1.5 line-clamp-1">{book.author}</p>

        <div className="flex items-center gap-1 text-[11px] sm:text-xs text-amber-500 mb-2">
          <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
          <span className="font-semibold text-slate">
            {Number(book.average_rating || 0).toFixed(1)}
          </span>
          <span className="text-slate-muted">({book.ratings_count || 0})</span>
        </div>

        <div className="mt-auto pt-2 border-t border-border/70 flex items-center justify-between gap-1.5">
          <PriceDisplay
            originalPrice={price.originalPrice}
            finalPrice={price.finalPrice}
            discountPercent={price.discountPercent}
            size="sm"
          />
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(book.id, defaultFormat, 1)}
            aria-label={`Add ${book.title} to cart`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet text-white hover:bg-violet-dark disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.article>
  );
}
