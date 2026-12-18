import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, RotateCcw, Loader2 } from 'lucide-react';
import { booksApi, categoriesApi } from '../../services/storeApi.js';
import { BookGrid } from '../../components/common/BookGrid.jsx';
import { EmptyState } from '../../components/feedback/EmptyState.jsx';
import { Pagination } from '../../components/ui/Pagination.jsx';
import { Dropdown } from '../../components/ui/Dropdown.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { BookReaderModal } from '../reader/BookReaderModal.jsx';

const SORT_OPTIONS = [
  { value: 'latest', label: 'Latest Arrivals' },
  { value: 'popular', label: 'Most Popular' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
];

const FORMAT_OPTIONS = [
  { value: '', label: 'All Formats' },
  { value: 'physical', label: 'Physical Print' },
  { value: 'digital', label: 'Digital PDF' },
  { value: 'both', label: 'Print & Digital' },
];

export function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [books, setBooks] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [categories, setCategories] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewBook, setPreviewBook] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const format = searchParams.get('format') || '';
  const language = searchParams.get('language') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'latest';
  const discounted = searchParams.get('discounted') || '';
  const page = Number(searchParams.get('page') || 1);

  useEffect(() => {
    categoriesApi.list().then(setCategories).catch(() => {});
    booksApi
      .filters()
      .then((res) => setLanguages(res?.languages || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchBooks() {
      try {
        setLoading(true);
        setError('');
        const params = {
          page,
          limit: 12,
          sort,
          ...(q && { q }),
          ...(category && { category }),
          ...(format && { format }),
          ...(language && { language }),
          ...(minPrice && { minPrice }),
          ...(maxPrice && { maxPrice }),
          ...(discounted && { discounted }),
        };
        const res = await booksApi.list(params);
        if (!active) return;
        setBooks(res.data || []);
        setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchBooks();
    return () => {
      active = false;
    };
  }, [q, category, format, language, minPrice, maxPrice, sort, discounted, page]);

  const updateFilter = useCallback(
    (key, value) => {
      const next = new URLSearchParams(searchParams);
      if (value) next.set(key, value);
      else next.delete(key);
      next.set('page', '1');
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const resetFilters = () => {
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-slate">Book Marketplace</h1>
          <p className="text-sm text-slate-muted mt-1">
            {meta.total} {meta.total === 1 ? 'book' : 'books'} available
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            className="lg:hidden"
            onClick={() => setFiltersOpen((prev) => !prev)}
          >
            <SlidersHorizontal className="w-4 h-4" />
            {filtersOpen ? 'Hide Filters' : 'Filters'}
          </Button>
          <Dropdown
            label="Sort by"
            options={SORT_OPTIONS}
            value={sort}
            onChange={(val) => updateFilter('sort', val)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Filter Sidebar (collapsible on mobile) */}
        <aside
          className={`${
            filtersOpen ? 'block' : 'hidden'
          } lg:block lg:col-span-3 space-y-6 rounded-xl border border-border bg-surface p-5 h-fit shadow-xs`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-950">
              <SlidersHorizontal className="w-4 h-4 text-zinc-500" /> Filters
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-950 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="h-9 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-900 shadow-xs"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Format */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-muted mb-2">
              Format
            </label>
            <div className="space-y-1.5">
              {FORMAT_OPTIONS.map((opt) => (
                <label key={opt.value} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="radio"
                    name="format"
                    checked={format === opt.value}
                    onChange={() => updateFilter('format', opt.value)}
                    className="accent-violet"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Language */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
              Language
            </label>
            <select
              value={language}
              onChange={(e) => updateFilter('language', e.target.value)}
              className="h-9 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-900 shadow-xs"
            >
              <option value="">Any Language</option>
              {languages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
              Price Range (₹)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="0"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => updateFilter('minPrice', e.target.value)}
                className="h-9 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm shadow-xs"
              />
              <input
                type="number"
                min="0"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => updateFilter('maxPrice', e.target.value)}
                className="h-9 w-full rounded-md border border-zinc-200 bg-white px-3 text-sm shadow-xs"
              />
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-7 h-7 animate-spin text-violet" />
            </div>
          ) : error ? (
            <EmptyState
              title="Could not load books"
              description={error}
              action={<Button onClick={() => window.location.reload()}>Retry</Button>}
            />
          ) : books.length === 0 ? (
            <EmptyState
              title="No matching books found"
              description="Try clearing your filters or searching for another title or author."
              action={<Button onClick={resetFilters}>Clear Filters</Button>}
            />
          ) : (
            <>
              <BookGrid books={books} onQuickPreview={setPreviewBook} />
              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                onPageChange={(nextPage) => {
                  const next = new URLSearchParams(searchParams);
                  next.set('page', String(nextPage));
                  setSearchParams(next);
                }}
              />
            </>
          )}
        </div>
      </div>

      <BookReaderModal
        open={Boolean(previewBook)}
        onClose={() => setPreviewBook(null)}
        title={previewBook?.title}
        author={previewBook?.author}
        pdfUrl={previewBook?.preview?.preview_pdf_url}
        isPreview
        sampleStartPage={previewBook?.preview?.sample_start_page || 1}
        sampleEndPage={previewBook?.preview?.sample_end_page || 10}
      />
    </div>
  );
}
