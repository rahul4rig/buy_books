import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { customersApi } from '../../services/adminApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useAdminAuth } from '../../context/AdminAuthContext.jsx';
import { formatDate } from '../../utils/format.js';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';

export function CustomersPage() {
  const { showToast } = useToast();
  const { admin } = useAdminAuth();
  const [users, setUsers] = useState([]);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => customersApi.list().then(setUsers).catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const handleToggle = async (u) => {
    try {
      await customersApi.toggleStatus(u.id, !u.is_active);
      await load();
      showToast(`User ${u.is_active ? 'deactivated' : 'activated'}.`, 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!confirmDeleteUser) return;
    try {
      setDeleting(true);
      await customersApi.remove(confirmDeleteUser.id);
      setConfirmDeleteUser(null);
      await load();
      showToast('User deleted from database.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl text-slate">Users</h1>
        <p className="text-sm text-slate-muted">
          View registered &amp; logged-in users, manage account access, or delete users from the
          database.
        </p>
      </div>

      <DataTable
        columns={[
          {
            key: 'full_name',
            label: 'Name',
            render: (u) => <span className="font-bold">{u.full_name || '—'}</span>,
          },
          { key: 'phone', label: 'Phone', render: (u) => u.phone || '—' },
          { key: 'email', label: 'Email', render: (u) => u.email || '—' },
          {
            key: 'role',
            label: 'Role',
            render: (u) => (
              <Badge tone={u.role === 'admin' ? 'lavender' : 'slate'} className="capitalize">
                {u.role}
              </Badge>
            ),
          },
          {
            key: 'session',
            label: 'Session',
            render: (u) => (
              <Badge tone={u.is_logged_in ? 'success' : 'slate'}>
                {u.is_logged_in ? 'Logged In' : 'Offline'}
              </Badge>
            ),
          },
          {
            key: 'last_login',
            label: 'Last Login',
            render: (u) => formatDate(u.last_login_at),
          },
          {
            key: 'status',
            label: 'Account',
            render: (u) => (
              <Badge tone={u.is_active ? 'mint' : 'danger'}>
                {u.is_active ? 'Active' : 'Inactive'}
              </Badge>
            ),
          },
          {
            key: 'actions',
            label: 'Actions',
            render: (u) => {
              const isSelf = u.id === admin?.id;
              return (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isSelf}
                    onClick={() => handleToggle(u)}
                  >
                    {u.is_active ? 'Deactivate' : 'Activate'}
                  </Button>
                  <button
                    type="button"
                    disabled={isSelf}
                    onClick={() => setConfirmDeleteUser(u)}
                    title={isSelf ? 'Cannot delete your own admin account' : 'Delete user'}
                    className="rounded-lg p-1.5 text-coral hover:bg-coral/10 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            },
          },
        ]}
        rows={users}
        emptyMessage="No users registered yet."
      />

      <Modal
        open={Boolean(confirmDeleteUser)}
        onClose={() => setConfirmDeleteUser(null)}
        title="Delete User"
        maxWidth="max-w-md"
      >
        <p className="text-sm text-slate-muted mb-6">
          Are you sure you want to permanently delete{' '}
          <span className="font-bold text-slate">
            {confirmDeleteUser?.full_name || confirmDeleteUser?.phone || confirmDeleteUser?.email}
          </span>{' '}
          from the database? This action cannot be undone.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setConfirmDeleteUser(null)} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete} loading={deleting}>
            Delete User
          </Button>
        </div>
      </Modal>
    </div>
  );
}
