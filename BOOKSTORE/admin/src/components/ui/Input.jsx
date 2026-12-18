export function Input({ label, error, className = '', id, ...props }) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-bold uppercase tracking-wider text-slate-muted">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`flex h-9 w-full rounded-lg border border-border bg-surface px-3 py-1 text-sm text-slate shadow-xs transition-colors placeholder:text-slate-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet/30 focus-visible:border-violet ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
