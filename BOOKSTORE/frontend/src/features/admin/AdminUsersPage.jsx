import { useEffect, useState } from 'react';
import { Trash2, MapPin } from 'lucide-react';
import { adminUsersApi } from '../../services/adminApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDate } from '../../utils/format.js';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';

export function AdminUsersPage() {
  const { showToast } = useToast();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null);
  const [addressModalUser, setAddressModalUser] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => adminUsersApi.list().then(setUsers).catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const handleToggle = async (u) => {
    try {
      await adminUsersApi.toggleStatus(u.id, !u.is_active);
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
      await adminUsersApi.remove(confirmDeleteUser.id);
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
          View registered &amp; logged-in users, saved delivery addresses, manage account access, or
          delete users from the database.
        </p>
      </div>

      <DataTable
        columns={[
          { key: 'full_name', label: 'Name', render: (u) => <span className="font-bold">{u.full_name || '—'}</span> },
          { key: 'phone', label: 'Phone', render: (u) => u.phone || '—' },
          { key: 'email', label: 'Email', render: (u) => u.email || '—' },
          {
            key: 'addresses',
            label: 'Saved Address',
            render: (u) => {
              const list = u.addresses || [];
              if (list.length === 0) return <span className="text-slate-muted">—</span>;
              const primary = list[0];
              return (
                <button
                  type="button"
                  onClick={() => setAddressModalUser(u)}
                  className="text-left group max-w-56 cursor-pointer"
                >
                  <p className="text-xs font-medium text-slate truncate group-hover:text-violet">
                    {primary.address_line1}
                  </p>
                  <p className="text-[11px] text-slate-muted truncate">
                    {primary.city}, {primary.state} - {primary.postal_code}
                    {list.length > 1 ? ` (+${list.length - 1} more)` : ''}
                  </p>
                </button>
              );
            },
          },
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
          { key: 'last_login', label: 'Last Login', render: (u) => formatDate(u.last_login_at) },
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
              const isSelf = u.id === currentUser?.id;
              return (
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" disabled={isSelf} onClick={() => handleToggle(u)}>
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
        open={Boolean(addressModalUser)}
        onClose={() => setAddressModalUser(null)}
        title={`Saved Addresses — ${addressModalUser?.full_name || addressModalUser?.phone || 'User'}`}
        maxWidth="max-w-lg"
      >
        <div className="space-y-3">
          {(addressModalUser?.addresses || []).map((addr) => (
            <div key={addr.id} className="rounded-xl border border-border bg-ivory/60 p-3.5 text-sm space-y-1">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-coral shrink-0" />
                <span className="font-bold text-slate">{addr.full_name}</span>
                {addr.is_default && <Badge tone="mint">Default</Badge>}
              </div>
              <p className="text-slate-muted">{addr.address_line1}</p>
              {addr.landmark && (
                <p className="text-xs text-slate-muted">Landmark: {addr.landmark}</p>
              )}
              {addr.address_line2 && <p className="text-slate-muted">{addr.address_line2}</p>}
              <p className="text-slate-muted">
                {addr.city}, {addr.state} - {addr.postal_code}, {addr.country || 'India'}
              </p>
              <p className="text-xs text-slate-muted">Phone: {addr.phone}</p>
            </div>
          ))}
        </div>
      </Modal>

      <Modal open={Boolean(confirmDeleteUser)} onClose={() => setConfirmDeleteUser(null)} title="Delete User" maxWidth="max-w-md">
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
