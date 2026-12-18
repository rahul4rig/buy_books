import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-violet text-white hover:bg-violet-dark shadow-xs',
  secondary: 'bg-coral text-white hover:brightness-95 shadow-xs',
  outline: 'border border-border bg-surface text-slate hover:bg-ivory-dark shadow-xs',
  ghost: 'text-slate hover:bg-ivory-dark',
  mint: 'bg-mint text-slate hover:brightness-95',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-xs',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs rounded-lg',
  md: 'h-9 px-4 py-2 text-sm rounded-lg',
  lg: 'h-11 px-5 text-sm rounded-xl',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet/40 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}
