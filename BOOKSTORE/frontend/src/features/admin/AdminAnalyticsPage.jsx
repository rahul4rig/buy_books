import { useEffect, useState } from 'react';
import { analyticsApi } from '../../services/adminApi.js';
import { formatCurrency } from '../../utils/format.js';
import { SalesBarChart } from '../../components/charts/SalesBarChart.jsx';

export function AdminAnalyticsPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    analyticsApi.dashboard().then(setData).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="font-editorial text-3xl text-slate">Sales Analytics</h1>
      <div className="rounded-xl border border-border bg-surface p-6">
        <h2 className="text-lg font-bold text-slate mb-3">Monthly Revenue Trend</h2>
        <SalesBarChart data={data?.monthlySales || []} />
      </div>

      <div className="rounded-xl border border-border bg-surface p-6 space-y-3">
        <h2 className="text-lg font-bold text-slate">Top Performing Books</h2>
        {(data?.bestSellingBooks || []).map((b) => (
          <div key={b.id} className="flex justify-between text-sm border-b border-border/60 pb-2">
            <span className="font-semibold">{b.title}</span>
            <span className="text-slate-muted">
              {b.sales_count} units • {formatCurrency(b.price)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
