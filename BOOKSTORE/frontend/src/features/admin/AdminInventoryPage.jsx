import { useEffect, useState } from 'react';
import { adminInventoryApi } from '../../services/adminApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';

export function AdminInventoryPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const load = () => adminInventoryApi.list(lowStockOnly).then(setItems).catch(() => {});
  useEffect(() => { load(); }, [lowStockOnly]);

  const handleStockAdjust = async (bookId, nextStock) => {
    try {
      await adminInventoryApi.update(bookId, { stock_quantity: Math.max(0, nextStock) });
      await load();
      showToast('Stock updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-editorial text-3xl text-slate">Inventory Management</h1>
        <Button
          variant={lowStockOnly ? 'secondary' : 'outline'}
          onClick={() => setLowStockOnly((prev) => !prev)}
        >
          {lowStockOnly ? 'Showing Low Stock Only' : 'Filter Low Stock'}
        </Button>
      </div>

      <DataTable
        columns={[
          { key: 'title', label: 'Book', render: (r) => <span className="font-bold">{r.book?.title}</span> },
          { key: 'sku', label: 'SKU' },
          { key: 'stock_quantity', label: 'Stock' },
          {
            key: 'status',
            label: 'Health',
            render: (r) => (
              <Badge tone={r.is_low_stock ? 'danger' : 'success'}>
                {r.is_low_stock ? 'Low Stock' : 'Healthy'}
              </Badge>
            ),
          },
          {
            key: 'adjust',
            label: 'Quick Adjust',
            render: (r) => (
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => handleStockAdjust(r.book_id, r.stock_quantity - 5)}>
                  -5
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleStockAdjust(r.book_id, r.stock_quantity + 10)}>
                  +10
                </Button>
              </div>
            ),
          },
        ]}
        rows={items}
      />
    </div>
  );
}
