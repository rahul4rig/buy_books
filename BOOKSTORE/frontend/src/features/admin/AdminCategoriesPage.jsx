import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { adminCategoriesApi } from '../../services/adminApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';

export function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const load = () => adminCategoriesApi.list().then(setCategories).catch(() => {});
  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await adminCategoriesApi.create({ name, description });
      setName('');
      setDescription('');
      await load();
      showToast('Category created.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    await adminCategoriesApi.remove(id);
    await load();
    showToast('Category deleted.', 'info');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-editorial text-3xl text-slate">Categories</h1>

      <form onSubmit={handleCreate} className="rounded-xl border border-border bg-surface p-5 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-48">
          <Input label="Category Name" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="flex-1 min-w-56">
          <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <Button type="submit">Add Category</Button>
      </form>

      <DataTable
        columns={[
          { key: 'name', label: 'Name', render: (c) => <span className="font-bold">{c.name}</span> },
          { key: 'slug', label: 'Slug' },
          { key: 'description', label: 'Description' },
          {
            key: 'actions',
            label: 'Actions',
            render: (c) => (
              <button type="button" onClick={() => handleDelete(c.id)} className="text-coral cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            ),
          },
        ]}
        rows={categories}
      />
    </div>
  );
}
