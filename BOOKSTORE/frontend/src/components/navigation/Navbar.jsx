import { useCallback } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { BookMarked, ShoppingBag, Heart, User, Library, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useStoreSettings } from '../../context/StoreSettingsContext.jsx';
import { SearchBar } from '../common/SearchBar.jsx';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount, setDrawerOpen } = useCart();
  const { settings } = useStoreSettings();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const storeName = settings?.store_name || 'Bookstore';

  const isBooksPage = pathname === '/books';
  const currentQuery = isBooksPage ? searchParams.get('q') || '' : '';

  const applyBooksSearch = useCallback(
    (query) => {
      if (isBooksPage) {
        const next = new URLSearchParams(searchParams);
        if (query) next.set('q', query);
        else next.delete('q');
        next.set('page', '1');
        setSearchParams(next);
      } else {
        navigate(query ? `/books?q=${encodeURIComponent(query)}` : '/books');
      }
    },
    [isBooksPage, searchParams, setSearchParams, navigate]
  );

  const handleDebouncedSearch = useCallback(
    (query) => {
      if (!isBooksPage) return;
      if (query !== currentQuery) {
        applyBooksSearch(query);
      }
    },
    [isBooksPage, currentQuery, applyBooksSearch]
  );

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-ivory/95 backdrop-blur-md">
      <div className="mx-auto flex flex-wrap md:flex-nowrap items-center justify-between gap-2.5 md:gap-3 px-4 py-2.5 md:py-0 md:h-16 max-w-7xl sm:px-6">
        <Link to="/" className="order-1 flex items-center gap-2.5 shrink-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet text-white shadow-xs">
            <BookMarked className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="font-editorial text-lg sm:text-xl text-slate block leading-none truncate">
              {storeName}
            </span>
            <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-widest text-slate-muted">
              Editorial Bookstore
            </span>
          </div>
        </Link>

        <div className="order-3 w-full md:order-2 md:w-auto md:flex-1 md:max-w-md">
          <SearchBar
            defaultValue={currentQuery}
            onSearch={applyBooksSearch}
            onDebouncedChange={isBooksPage ? handleDebouncedSearch : undefined}
            placeholder="Search books or authors..."
          />
        </div>

        <div className="order-2 md:order-3 flex items-center gap-2 shrink-0">
          {isAuthenticated && user?.role === 'admin' && (
            <Link
              to="/admin"
              className="hidden sm:inline-flex h-9 items-center rounded-lg bg-lavender px-3 text-xs font-semibold text-violet hover:brightness-95 transition-all"
            >
              Admin
            </Link>
          )}

          {isAuthenticated && (
            <>
              <Link
                to="/account/library"
                className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-slate hover:bg-lavender hover:text-violet transition-colors"
                title="My Digital Library"
              >
                <Library className="w-4 h-4" />
                <span className="hidden xl:inline">Library</span>
              </Link>
              <Link
                to="/account/wishlist"
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-lg text-slate hover:bg-lavender hover:text-violet transition-colors"
                aria-label="Wishlist"
              >
                <Heart className="w-4 h-4" />
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Your reading bag"
            title="Your reading bag"
            className="relative flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-slate shadow-xs hover:border-violet hover:text-violet transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden lg:inline text-xs font-semibold">Reading Bag</span>
            {itemCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-coral px-1 text-[10px] font-bold text-white">
                {itemCount}
              </span>
            )}
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-1.5">
              <Link
                to="/account"
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-lavender px-2.5 sm:px-3 text-xs font-semibold text-violet hover:brightness-95 transition-all"
              >
                <User className="w-3.5 h-3.5" />
                <span className="hidden sm:inline max-w-24 truncate">
                  {user?.fullName || 'Account'}
                </span>
              </Link>
              <button
                type="button"
                onClick={logout}
                aria-label="Logout"
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-lg text-slate-muted hover:bg-ivory-dark hover:text-coral cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex h-9 items-center rounded-lg bg-violet px-3.5 sm:px-4 text-xs font-semibold text-white shadow-xs hover:bg-violet-dark transition-colors"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
