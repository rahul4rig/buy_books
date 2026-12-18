import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { adminReviewsApi } from '../../services/adminApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';

export function AdminReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState([]);

  const load = () => adminReviewsApi.list().then(setReviews).catch(() => {});
  useEffect(() => { load(); }, []);

  const handleModerate = async (r) => {
    await adminReviewsApi.moderate(r.id, !r.is_approved);
    await load();
    showToast(r.is_approved ? 'Review hidden.' : 'Review approved.', 'info');
  };

  const handleDelete = async (id) => {
    await adminReviewsApi.remove(id);
    await load();
    showToast('Review deleted.', 'info');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-editorial text-3xl text-slate">Review Moderation</h1>
      <DataTable
        columns={[
          { key: 'book', label: 'Book', render: (r) => <span className="font-bold">{r.book?.title}</span> },
          { key: 'author', label: 'Reader', render: (r) => r.author?.full_name || r.author?.email },
          { key: 'rating', label: 'Rating', render: (r) => `${r.rating} / 5` },
          { key: 'comment', label: 'Comment', render: (r) => <p className="max-w-xs truncate">{r.comment}</p> },
          {
            key: 'status',
            label: 'Status',
            render: (r) => <Badge tone={r.is_approved ? 'success' : 'warning'}>{r.is_approved ? 'Approved' : 'Hidden'}</Badge>,
          },
          {
            key: 'actions',
            label: 'Actions',
            render: (r) => (
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => handleModerate(r)}>
                  {r.is_approved ? 'Hide' : 'Approve'}
                </Button>
                <button type="button" onClick={() => handleDelete(r.id)} className="text-coral cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ),
          },
        ]}
        rows={reviews}
      />
    </div>
  );
}
