import { formatCurrency } from '../../utils/format.js';

export function SalesBarChart({ data = [] }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-border bg-ivory/60 text-sm text-slate-muted">
        No paid orders recorded yet.
      </div>
    );
  }

  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1);

  return (
    <div className="flex items-end gap-3 sm:gap-4 h-56 pt-6 pb-2 px-2 overflow-x-auto">
      {data.map((item) => {
        const heightPct = Math.max(8, Math.round((item.revenue / maxRevenue) * 100));
        return (
          <div key={item.month} className="flex-1 min-w-12 flex flex-col items-center gap-2 h-full justify-end">
            <span className="text-[11px] font-semibold text-slate whitespace-nowrap">
              {formatCurrency(item.revenue)}
            </span>
            <div className="w-full max-w-10 bg-lavender rounded-t-md flex items-end h-full overflow-hidden">
              <div
                style={{ height: `${heightPct}%` }}
                className="w-full bg-violet rounded-t-md transition-all duration-500"
              />
            </div>
            <span className="text-xs text-slate-muted">{item.month}</span>
          </div>
        );
      })}
    </div>
  );
}
