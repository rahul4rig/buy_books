import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ShoppingBag,
  Zap,
  Eye,
  Heart,
  Star,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Truck,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { booksApi, reviewsApi } from '../../services/storeApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getBookPriceDetails, formatCurrency, formatDate } from '../../utils/format.js';
import { ProductGallery } from '../../components/common/ProductGallery.jsx';
import { BookCarousel } from '../../components/common/BookCarousel.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { EmptyState } from '../../components/feedback/EmptyState.jsx';
import { BookReaderModal } from '../reader/BookReaderModal.jsx';

export function BookDetailsPage() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart, toggleWishlist, wishlistIds } = useCart();
  const { showToast } = useToast();

  const [book, setBook] = useState(null);
  const [related, setRelated] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedFormat, setSelectedFormat] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [readerOpen, setReaderOpen] = useState(false);
  const [quickPreviewBook, setQuickPreviewBook] = useState(null);

  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadBook() {
      try {
        setLoading(true);
        setError('');
        setQuantity(1);
        const data = await booksApi.getOne(idOrSlug);
        if (!active) return;
        setBook(data);
        setSelectedFormat(data.format === 'both' ? null : data.format);

        const [rel, arrivals, revs] = await Promise.all([
          booksApi.related(data.id).catch(() => []),
          booksApi.newArrivals().catch(() => []),
          reviewsApi.getByBook(data.id).catch(() => []),
        ]);
        if (active) {
          setRelated((rel || []).filter((b) => b.id !== data.id));
          setNewArrivals((arrivals || []).filter((b) => b.id !== data.id));
          setReviews(revs || []);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadBook();
    return () => {
      active = false;
    };
  }, [idOrSlug]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-violet" />
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          title="Book not found"
          description={error || 'This book may have been unpublished or removed.'}
          action={<Button onClick={() => navigate('/books')}>Back to Marketplace</Button>}
        />
      </div>
    );
  }

  const activeFormat = selectedFormat || (book.format === 'digital' ? 'digital' : 'physical');
  const price = getBookPriceDetails(book, activeFormat);
  const physicalPrice = getBookPriceDetails(book, 'physical');
  const digitalPrice = getBookPriceDetails(book, 'digital');
  const isWishlisted = wishlistIds.has(book.id);
  const formatRequired = book.format === 'both' && !selectedFormat;
  const outOfStock = !formatRequired && activeFormat === 'physical' && (book.available_stock ?? 0) <= 0;
  const maxQty = Math.min(10, Math.max(1, book.available_stock || 1));

  // Combine related + new arrivals cleanly for bottom suggestions
  const relatedIds = new Set(related.map((b) => b.id));
  const suggestedNewBooks = newArrivals.filter((b) => !relatedIds.has(b.id));

  const requireFormatSelection = () => {
    if (formatRequired) {
      showToast('Please select Paperback or Digital PDF first.', 'info');
      return false;
    }
    return true;
  };

  const handleAddToCart = async () => {
    if (!requireFormatSelection()) return;
    await addToCart(book.id, activeFormat, activeFormat === 'digital' ? 1 : quantity);
  };

  const handleBuyNow = async () => {
    if (!requireFormatSelection()) return;
    if (!isAuthenticated) {
      showToast('Please sign in to continue to checkout.', 'error');
      navigate('/login');
      return;
    }
    navigate('/checkout', {
      state: {
        directItem: {
          book_id: book.id,
          format: activeFormat,
          quantity: activeFormat === 'digital' ? 1 : quantity,
          book,
        },
      },
    });
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Please sign in to write a review.', 'error');
      return;
    }
    try {
      setSubmittingReview(true);
      await reviewsApi.submit({
        book_id: book.id,
        rating,
        title: reviewTitle || null,
        comment: reviewComment,
      });
      const updated = await reviewsApi.getByBook(book.id);
      setReviews(updated);
      setReviewTitle('');
      setReviewComment('');
      showToast('Review published!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:py-8 sm:px-6 pb-28 lg:pb-12 space-y-10 sm:space-y-12">
      {/* Breadcrumb (Amazon/Flipkart style) */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-muted overflow-x-auto whitespace-nowrap">
        <Link to="/" className="hover:text-violet">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <Link to="/books" className="hover:text-violet">Books</Link>
        {book.category && (
          <>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <Link
              to={`/books?category=${encodeURIComponent(book.category.slug)}`}
              className="hover:text-violet"
            >
              {book.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <span className="font-semibold text-slate truncate">{book.title}</span>
      </nav>

      {/* Main 3-Column Amazon Book Layout (3 / 6 / 3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left (3 cols): Compact Amazon-style Cover + Read Sample */}
        <div className="lg:col-span-3 lg:sticky lg:top-20">
          <div className="w-full max-w-[230px] sm:max-w-[260px] mx-auto lg:max-w-none space-y-3">
            <div className="relative">
              <ProductGallery coverUrl={book.cover_url} images={book.images} title={book.title} />
              <button
                type="button"
                onClick={() => toggleWishlist(book.id)}
                aria-label="Toggle wishlist"
                className={`absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full border shadow-sm cursor-pointer ${
                  isWishlisted
                    ? 'border-coral/30 bg-coral text-white'
                    : 'border-border bg-surface/95 text-slate hover:text-coral'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            {book.preview && (
              <Button
                variant="outline"
                size="md"
                onClick={() => setReaderOpen(true)}
                className="w-full"
              >
                <Eye className="w-4 h-4 text-coral" /> Read sample
              </Button>
            )}
          </div>
        </div>

        {/* Center (6 cols): Amazon Book Details Column */}
        <div className="lg:col-span-6 space-y-4">
          <div className="border-b border-border pb-3.5 space-y-1.5">
            <h1 className="font-editorial text-2xl sm:text-3xl text-slate leading-snug">
              {book.title}
            </h1>
            <p className="text-sm text-slate-muted">
              by <span className="font-semibold text-violet">{book.author}</span> (Author)
              {book.publisher ? ` • ${book.publisher}` : ''}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-sm font-bold text-slate">
                {Number(book.average_rating || 0).toFixed(1)}
              </span>
              <div className="flex items-center gap-0.5 text-amber-500">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < Math.round(book.average_rating || 0) ? 'fill-current' : 'text-slate/20'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-violet">
                {book.ratings_count || 0} {book.ratings_count === 1 ? 'rating' : 'ratings'}
              </span>
              {book.category && (
                <Badge tone="lavender" className="sm:ml-auto">
                  {book.category.name}
                </Badge>
              )}
            </div>
          </div>

          {/* Amazon-style Price Block */}
          <div className="border-b border-border pb-3.5 space-y-1">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              {price.discountPercent > 0 && (
                <span className="text-2xl font-light text-coral">
                  -{Math.round(price.discountPercent)}%
                </span>
              )}
              <span className="text-3xl font-bold text-slate">
                {formatCurrency(price.finalPrice)}
              </span>
            </div>
            {price.hasDiscount && (
              <p className="text-xs text-slate-muted">
                M.R.P.: <span className="line-through">{formatCurrency(price.originalPrice)}</span>
              </p>
            )}
            <p className="text-xs text-slate-muted">Inclusive of all taxes</p>
            {/* Mobile Stock & Quantity (visible on < lg where Buy Box is hidden) */}
            <div className="lg:hidden pt-1.5 flex flex-wrap items-center justify-between gap-2">
              {formatRequired ? (
                <span className="text-xs font-semibold text-coral">
                  Select Paperback or Digital PDF below
                </span>
              ) : activeFormat === 'physical' ? (
                outOfStock ? (
                  <span className="text-xs font-semibold text-red-600">Out of stock</span>
                ) : (
                  <span className="text-xs font-semibold text-emerald-700">
                    In stock ({book.available_stock} left)
                  </span>
                )
              ) : (
                <span className="text-xs font-semibold text-emerald-700">
                  Instant Digital Library access
                </span>
              )}

              {!formatRequired && activeFormat === 'physical' && !outOfStock && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-muted font-medium">Qty:</span>
                  <select
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="h-8 rounded-lg border border-border bg-surface px-2 text-xs font-semibold text-slate"
                  >
                    {Array.from({ length: maxQty }).map((_, idx) => (
                      <option key={idx + 1} value={idx + 1}>
                        {idx + 1}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Compact Inline Format Selector (never half-empty) */}
          <div className="space-y-2 border-b border-border pb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-muted">
              {book.format === 'both' ? 'Select Format *' : 'Format'}
            </p>
            <div className="flex flex-wrap gap-3">
              {(book.format === 'physical' || book.format === 'both') && (
                <button
                  type="button"
                  onClick={() => setSelectedFormat('physical')}
                  className={`min-w-[150px] rounded-lg border-2 px-3.5 py-2 text-left transition-all cursor-pointer ${
                    selectedFormat === 'physical'
                      ? 'border-violet bg-lavender/35'
                      : 'border-border bg-surface hover:border-violet/40'
                  }`}
                >
                  <span className="block text-xs font-semibold text-slate">Paperback</span>
                  <span className="block text-sm font-bold text-slate mt-0.5">
                    {formatCurrency(physicalPrice.finalPrice)}
                  </span>
                </button>
              )}
              {(book.format === 'digital' || book.format === 'both') && (
                <button
                  type="button"
                  onClick={() => setSelectedFormat('digital')}
                  className={`min-w-[150px] rounded-lg border-2 px-3.5 py-2 text-left transition-all cursor-pointer ${
                    selectedFormat === 'digital'
                      ? 'border-violet bg-lavender/35'
                      : 'border-border bg-surface hover:border-violet/40'
                  }`}
                >
                  <span className="block text-xs font-semibold text-slate">Digital PDF</span>
                  <span className="block text-sm font-bold text-slate mt-0.5">
                    {formatCurrency(digitalPrice.finalPrice)}
                  </span>
                </button>
              )}
            </div>
            {formatRequired && (
              <p className="text-xs font-semibold text-coral">
                Please select Paperback or Digital PDF to add to cart or buy.
              </p>
            )}
          </div>

          {/* About this book */}
          <div className="space-y-1.5 border-b border-border pb-4">
            <h2 className="text-sm font-bold text-slate">About this book</h2>
            <p className="text-sm text-slate-muted leading-relaxed whitespace-pre-line">
              {book.description || 'No description provided.'}
            </p>
          </div>

          {/* Amazon-style Horizontal Book Details Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
            <div className="rounded-lg border border-border bg-surface p-2.5 text-center">
              <p className="text-[11px] text-slate-muted">Print length</p>
              <p className="text-xs font-bold text-slate mt-0.5">
                {book.pages_count ? `${book.pages_count} pages` : '—'}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface p-2.5 text-center">
              <p className="text-[11px] text-slate-muted">Language</p>
              <p className="text-xs font-bold text-slate mt-0.5 truncate">{book.language}</p>
            </div>
            <div className="rounded-lg border border-border bg-surface p-2.5 text-center">
              <p className="text-[11px] text-slate-muted">Publisher</p>
              <p className="text-xs font-bold text-slate mt-0.5 truncate">
                {book.publisher || '—'}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface p-2.5 text-center">
              <p className="text-[11px] text-slate-muted">Published</p>
              <p className="text-xs font-bold text-slate mt-0.5 truncate">
                {formatDate(book.publication_date)}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-lg border border-border bg-surface p-2.5 text-center">
              <p className="text-[11px] text-slate-muted">ISBN-13</p>
              <p className="text-xs font-bold text-slate mt-0.5 truncate">{book.isbn || '—'}</p>
            </div>
          </div>
        </div>

        {/* Right (3 cols): Desktop Amazon Buy Box */}
        <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-20 rounded-xl border border-border bg-surface p-5 shadow-xs space-y-3.5">
          <div className="space-y-0.5">
            <span className="text-2xl font-bold text-slate">{formatCurrency(price.finalPrice)}</span>
            {price.hasDiscount && (
              <p className="text-xs text-slate-muted">
                M.R.P.: <span className="line-through">{formatCurrency(price.originalPrice)}</span>
              </p>
            )}
          </div>

          {formatRequired ? (
            <p className="text-xs font-semibold text-coral">
              Select Paperback or Digital PDF first
            </p>
          ) : activeFormat === 'physical' ? (
            <div className="space-y-1">
              <p className="text-xs text-slate-muted">
                <span className="font-semibold text-violet">FREE delivery</span> on orders over ₹499
              </p>
              {outOfStock ? (
                <span className="inline-flex items-center gap-1.5 text-sm text-red-600 font-semibold">
                  <AlertTriangle className="w-4 h-4" /> Out of stock
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-sm text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-4 h-4" /> In stock ({book.available_stock} left)
                </span>
              )}
            </div>
          ) : (
            <p className="text-xs text-emerald-700 font-semibold">
              Instant delivery to your Digital Library after checkout.
            </p>
          )}

          {!formatRequired && activeFormat === 'physical' && !outOfStock && (
            <div className="flex items-center justify-between text-sm pt-1">
              <span className="text-slate-muted font-medium">Quantity:</span>
              <select
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="h-8 rounded-lg border border-border bg-ivory px-2.5 text-sm font-semibold text-slate"
              >
                {Array.from({ length: maxQty }).map((_, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    {idx + 1}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-2 pt-1">
            <Button
              size="md"
              variant="secondary"
              disabled={outOfStock}
              onClick={handleAddToCart}
              className="w-full rounded-full"
            >
              <ShoppingBag className="w-4 h-4" /> Add to Cart
            </Button>
            <Button
              size="md"
              disabled={outOfStock}
              onClick={handleBuyNow}
              className="w-full rounded-full"
            >
              <Zap className="w-4 h-4" /> Buy Now
            </Button>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-border text-[11px] text-slate-muted">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-violet shrink-0" />
              <span>Secure Razorpay transaction</span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="w-3.5 h-3.5 text-coral shrink-0" />
              <span>Sold &amp; fulfilled by Atelier Books</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Customer Reviews */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-t border-border pt-10">
        <div className="lg:col-span-5">
          <h2 className="text-xl font-extrabold text-slate mb-3">Rate &amp; Review</h2>
          <form
            onSubmit={handleSubmitReview}
            className="rounded-xl border border-border bg-surface p-5 space-y-4"
          >
            <div>
              <label className="block text-sm font-medium text-slate mb-1.5">Your Rating</label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="cursor-pointer"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate/20'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              placeholder="Headline (optional)"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-surface px-3.5 text-sm"
            />
            <textarea
              required
              rows={3}
              placeholder="Share your thoughts on this book..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface p-3 text-sm"
            />
            <Button type="submit" loading={submittingReview}>
              Submit Review
            </Button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-xl font-extrabold text-slate">
            Customer Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <EmptyState
              title="No reviews yet"
              description="Be the first reader to review this edition."
            />
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-border bg-surface p-5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate">
                    {rev.author?.full_name || 'Verified Reader'}
                  </span>
                  <span className="text-xs text-slate-muted">{formatDate(rev.created_at)}</span>
                </div>
                <div className="flex gap-1 text-amber-400">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                {rev.title && <p className="text-sm font-semibold text-slate">{rev.title}</p>}
                <p className="text-sm text-slate-muted leading-relaxed">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Bottom Recommendations (Amazon & Flipkart style: Similar Books + New Releases) */}
      {related.length > 0 && (
        <section className="border-t border-border pt-10 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate">Similar Books You Might Like</h2>
            <Link to="/books" className="text-xs sm:text-sm font-semibold text-coral hover:underline">
              Explore all
            </Link>
          </div>
          <BookCarousel books={related} onQuickPreview={setQuickPreviewBook} />
        </section>
      )}

      {suggestedNewBooks.length > 0 && (
        <section className="border-t border-border pt-10 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate">New Releases &amp; More Books</h2>
            <Link
              to="/books?sort=latest"
              className="text-xs sm:text-sm font-semibold text-coral hover:underline"
            >
              View new arrivals
            </Link>
          </div>
          <BookCarousel books={suggestedNewBooks} onQuickPreview={setQuickPreviewBook} />
        </section>
      )}

      {/* Mobile Sticky Bottom Action Bar (Amazon/Flipkart mobile style) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-surface/95 backdrop-blur-md px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg">
        <div className="grid grid-cols-2 gap-2.5 max-w-lg mx-auto">
          <Button
            size="md"
            variant="secondary"
            disabled={outOfStock}
            onClick={handleAddToCart}
            className="w-full rounded-full"
          >
            <ShoppingBag className="w-4 h-4" /> Add to Cart
          </Button>
          <Button
            size="md"
            disabled={outOfStock}
            onClick={handleBuyNow}
            className="w-full rounded-full"
          >
            <Zap className="w-4 h-4" /> Buy Now
          </Button>
        </div>
      </div>

      <BookReaderModal
        open={readerOpen || Boolean(quickPreviewBook)}
        onClose={() => {
          setReaderOpen(false);
          setQuickPreviewBook(null);
        }}
        title={quickPreviewBook ? quickPreviewBook.title : book.title}
        author={quickPreviewBook ? quickPreviewBook.author : book.author}
        pdfUrl={
          quickPreviewBook
            ? quickPreviewBook.preview?.preview_pdf_url
            : book.preview?.preview_pdf_url
        }
        isPreview
        sampleStartPage={
          (quickPreviewBook ? quickPreviewBook.preview?.sample_start_page : book.preview?.sample_start_page) || 1
        }
        sampleEndPage={
          (quickPreviewBook ? quickPreviewBook.preview?.sample_end_page : book.preview?.sample_end_page) || 10
        }
      />
    </div>
  );
}
