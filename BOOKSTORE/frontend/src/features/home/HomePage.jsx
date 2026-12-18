import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Eye,
  Truck,
  ShieldCheck,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { booksApi } from '../../services/storeApi.js';
import { EmptyState } from '../../components/feedback/EmptyState.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { formatCurrency, getBookPriceDetails } from '../../utils/format.js';

export function HomePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [spotlightBooks, setSpotlightBooks] = useState([]);

  useEffect(() => {
    let active = true;
    async function loadSpotlight() {
      try {
        setLoading(true);
        const featured = await booksApi.featured();
        if (!active) return;
        if (featured && featured.length > 0) {
          setSpotlightBooks(featured.slice(0, 2));
        } else {
          const latest = await booksApi.newArrivals();
          if (!active) return;
          setSpotlightBooks((latest || []).slice(0, 2));
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSpotlight();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex flex-col bg-ivory min-h-[calc(100dvh-4rem)] justify-start sm:justify-center pb-24 sm:pb-12">
      {/* Storefront Hero Banner with Editor's Spotlight */}
      <section className="mx-auto max-w-7xl w-full px-3 sm:px-6 pt-3 pb-4 sm:py-8">
        <div className="rounded-2xl border border-border bg-gradient-to-br from-surface via-surface to-lavender/45 p-4 sm:p-8 lg:p-10 shadow-sm">
          <div
            className={`grid grid-cols-1 items-center gap-5 lg:gap-8 ${
              loading || spotlightBooks.length > 0
                ? 'lg:grid-cols-12'
                : 'max-w-3xl mx-auto text-center'
            }`}
          >
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className={`${loading || spotlightBooks.length > 0 ? 'lg:col-span-7' : ''} space-y-3 sm:space-y-4`}
            >
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-ivory px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold text-slate">
                <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-coral" />
                Curated Print &amp; Digital Editions
              </div>

              <h1 className="font-editorial text-[26px] sm:text-4xl lg:text-[42px] leading-[1.12] tracking-tight text-slate">
                Discover books worth keeping,{' '}
                <span className="text-coral">read before you buy.</span>
              </h1>

              <p
                className={`text-xs sm:text-base text-slate-muted leading-relaxed ${
                  loading || spotlightBooks.length > 0 ? 'max-w-xl' : 'max-w-2xl mx-auto'
                }`}
              >
                Browse print paperbacks and instant digital PDFs. Flip through real sample chapters
                before adding to your shelf.
              </p>

              <div
                className={`grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 pt-0.5 ${
                  !loading && spotlightBooks.length === 0 ? 'sm:justify-center' : ''
                }`}
              >
                <Link to="/books" className="w-full sm:w-auto">
                  <Button size="md" className="w-full sm:w-auto sm:h-12 sm:px-6 sm:text-base">
                    <span className="sm:hidden">Marketplace</span>
                    <span className="hidden sm:inline">Browse Marketplace</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link to="/books?format=digital" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="md"
                    className="w-full sm:w-auto sm:h-12 sm:px-6 sm:text-base"
                  >
                    <span className="sm:hidden">Digital Books</span>
                    <span className="hidden sm:inline">Explore Digital Books</span>
                  </Button>
                </Link>
              </div>

              <div
                className={`flex flex-wrap items-center gap-x-3.5 sm:gap-x-5 gap-y-1.5 pt-0.5 text-[11px] sm:text-xs font-medium text-slate-muted ${
                  !loading && spotlightBooks.length === 0 ? 'justify-center' : ''
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-coral" /> Verified Razorpay Checkout
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-slate" /> Interactive Sample Reader
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-slate" /> Tracked Delivery
                </span>
              </div>
            </motion.div>

            {(loading || spotlightBooks.length > 0) && (
              <div className="lg:col-span-5">
                <div className="rounded-xl border border-border bg-ivory/80 p-3 sm:p-4">
                  <div className="flex items-center justify-between mb-2.5 sm:mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-muted">
                      Editor&apos;s Spotlight
                    </span>
                    <Link
                      to="/books?featured=true"
                      className="text-xs font-semibold text-coral hover:underline"
                    >
                      See featured
                    </Link>
                  </div>

                  {loading ? (
                    <div className="flex items-center justify-center py-16">
                      <Loader2 className="w-6 h-6 animate-spin text-violet" />
                    </div>
                  ) : (
                    <div
                      className={`grid gap-2.5 sm:gap-3 ${
                        spotlightBooks.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                      }`}
                    >
                      {spotlightBooks.map((book) => {
                        const preferredFormat = book.format === 'digital' ? 'digital' : 'physical';
                        const pricing = getBookPriceDetails(book, preferredFormat);
                        return (
                          <Link
                            key={book.id}
                            to={`/books/${book.slug || book.id}`}
                            className="group flex flex-col rounded-xl border border-border bg-surface p-2 sm:p-2.5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-slate/30 hover:shadow-sm"
                          >
                            <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-ivory-dark mb-2">
                              {book.cover_url ? (
                                <img
                                  src={book.cover_url}
                                  alt={book.title}
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center bg-ivory-dark">
                                  <BookOpen className="w-8 h-8 text-slate-muted" />
                                </div>
                              )}
                              <Badge
                                tone="lavender"
                                className="absolute top-2 left-2 capitalize text-[10px]"
                              >
                                {book.format === 'both' ? 'Print & PDF' : book.format}
                              </Badge>
                            </div>
                            <p className="text-xs sm:text-sm font-bold text-slate line-clamp-1">
                              {book.title}
                            </p>
                            <p className="text-[11px] sm:text-xs text-slate-muted truncate">
                              {book.author}
                            </p>
                            <div className="mt-1.5 flex items-baseline gap-1.5">
                              <span className="text-xs sm:text-sm font-extrabold text-slate">
                                {formatCurrency(pricing.finalPrice)}
                              </span>
                              {pricing.hasDiscount && (
                                <span className="text-[10px] font-semibold text-coral">
                                  -{pricing.discountPercent}%
                                </span>
                              )}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {error && !loading && (
        <section className="mx-auto max-w-7xl w-full px-4 pb-8 sm:px-6">
          <EmptyState title="Catalog unavailable" description={error} />
        </section>
      )}
    </div>
  );
}
