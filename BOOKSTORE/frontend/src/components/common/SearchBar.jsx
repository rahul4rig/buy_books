import { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';

export function SearchBar({
  defaultValue = '',
  onSearch,
  onDebouncedChange,
  debounceMs = 350,
  placeholder = 'Search by book title, author, or ISBN...',
  size = 'md',
}) {
  const [query, setQuery] = useState(defaultValue);
  const isFirstRender = useRef(true);
  const debouncedCbRef = useRef(onDebouncedChange);
  const defaultValueRef = useRef(defaultValue);

  debouncedCbRef.current = onDebouncedChange;
  defaultValueRef.current = defaultValue;

  useEffect(() => {
    setQuery(defaultValue);
  }, [defaultValue]);

  useEffect(() => {
    if (!debouncedCbRef.current) return undefined;
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return undefined;
    }
    const trimmed = query.trim();
    if (trimmed === String(defaultValueRef.current || '').trim()) {
      return undefined;
    }
    const timer = setTimeout(() => {
      debouncedCbRef.current?.(trimmed);
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [query, debounceMs]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    onSearch?.(trimmed);
  };

  const handleClear = () => {
    setQuery('');
    onSearch?.('');
    onDebouncedChange?.('');
  };

  return (
    <form onSubmit={handleSubmit} className="relative flex w-full items-center gap-2" role="search">
      <div className="relative flex-1 min-w-0">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-muted pointer-events-none" />
        <input
          type="text"
          required
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && query) handleClear();
          }}
          placeholder={placeholder}
          aria-label="Search books"
          className={`w-full rounded-xl border border-border bg-surface pl-10 pr-8 text-sm text-slate shadow-xs placeholder:text-slate-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet/30 focus-visible:border-violet ${
            size === 'lg' ? 'h-12' : 'h-9'
          }`}
        />
        {query && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-muted hover:text-slate cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      <button
        type="submit"
        className={`shrink-0 rounded-xl bg-violet px-4 font-semibold text-white shadow-xs hover:bg-violet-dark transition-colors cursor-pointer ${
          size === 'lg' ? 'h-12 text-sm px-5' : 'h-9 text-xs'
        }`}
      >
        Search
      </button>
    </form>
  );
}
