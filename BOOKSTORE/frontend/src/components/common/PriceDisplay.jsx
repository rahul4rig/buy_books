import { formatCurrency } from '../../utils/format.js';

export function PriceDisplay({ originalPrice, finalPrice, discountPercent, size = 'md' }) {
  const hasDiscount = Number(discountPercent || 0) > 0 && finalPrice < originalPrice;
  return (
    <div className="flex items-baseline gap-2 flex-wrap">
      <span
        className={`font-bold text-slate ${
          size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg'
        }`}
      >
        {formatCurrency(finalPrice)}
      </span>
      {hasDiscount && (
        <>
          <span className="text-xs text-slate-muted line-through">
            {formatCurrency(originalPrice)}
          </span>
          <span className="rounded-md bg-coral/15 px-1.5 py-0.5 text-[11px] font-bold text-coral">
            -{Math.round(discountPercent)}%
          </span>
        </>
      )}
    </div>
  );
}
