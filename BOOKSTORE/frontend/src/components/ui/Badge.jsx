const TONES = {
  lavender: 'border-violet/15 bg-lavender text-violet',
  mint: 'border-emerald-200/80 bg-mint/70 text-slate',
  coral: 'border-coral/20 bg-coral/15 text-coral',
  slate: 'border-border bg-ivory text-slate',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  danger: 'border-red-200 bg-red-50 text-red-700',
};

export function Badge({ children, tone = 'lavender', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold ${
        TONES[tone] || TONES.lavender
      } ${className}`}
    >
      {children}
    </span>
  );
}
