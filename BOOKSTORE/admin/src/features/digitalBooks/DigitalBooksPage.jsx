import { useEffect, useState } from 'react';
import { digitalBooksApi } from '../../services/adminApi.js';
import { formatCurrency } from '../../utils/format.js';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Badge } from '../../components/ui/Badge.jsx';

export function DigitalBooksPage() {
  const [books, setBooks] = useState([]);

  useEffect(() => {
    digitalBooksApi.list().then(setBooks).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl text-slate">Digital Books &amp; Previews</h1>
        <p className="text-sm text-slate-muted">
          Full PDFs are stored in the private `digital-books` bucket and served only via verified signed URLs.
        </p>
      </div>

      <DataTable
        columns={[
          { key: 'title', label: 'Book', render: (b) => <span className="font-bold">{b.title}</span> },
          { key: 'author', label: 'Author' },
          { key: 'digital_price', label: 'Digital Price', render: (b) => (b.digital_price ? formatCurrency(b.digital_price) : 'Uses base price') },
          {
            key: 'file',
            label: 'Private Digital PDF',
            render: (b) => (
              <Badge tone={b.digital_file_path ? 'success' : 'warning'}>
                {b.digital_file_path ? 'Uploaded' : 'Missing PDF'}
              </Badge>
            ),
          },
          {
            key: 'preview',
            label: 'Sample Preview',
            render: (b) => {
              const p = Array.isArray(b.book_previews) ? b.book_previews[0] : b.book_previews;
              return p ? (
                <Badge tone="mint">
                  Pages {p.sample_start_page}–{p.sample_end_page}
                </Badge>
              ) : (
                <Badge tone="slate">No preview</Badge>
              );
            },
          },
        ]}
        rows={books}
      />
    </div>
  );
}
