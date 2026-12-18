export function Input({
  label,
  error,
  helperText,
  className = '',
  id,
  ...props
}) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-slate">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`flex h-10 w-full rounded-lg border bg-surface px-3.5 py-2 text-sm text-slate shadow-xs transition-colors placeholder:text-slate-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet/30 disabled:cursor-not-allowed disabled:opacity-50 ${
          error ? 'border-red-500 focus-visible:ring-red-500/30' : 'border-border focus-visible:border-violet'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
      {!error && helperText && <p className="text-xs text-slate-muted">{helperText}</p>}
    </div>
  );
}
