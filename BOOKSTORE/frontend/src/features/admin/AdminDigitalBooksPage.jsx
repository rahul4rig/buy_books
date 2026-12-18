import { useEffect, useState } from 'react';
import { Plus, Upload, Pencil } from 'lucide-react';
import {
  adminDigitalBooksApi,
  adminProductsApi,
  adminCategoriesApi,
} from '../../services/adminApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatCurrency } from '../../utils/format.js';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Modal } from '../../components/ui/Modal.jsx';

const EMPTY_DIGITAL_FORM = {
  title: '',
  author: '',
  description: '',
  publisher: '',
  isbn: '',
  language: 'English',
  format: 'digital',
  category_id: '',
  price: 299,
  digital_price: 299,
  discount_percent: 0,
  is_published: true,
};

export function AdminDigitalBooksPage() {
  const { showToast } = useToast();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_DIGITAL_FORM);
  const [saving, setSaving] = useState(false);

  const [coverFile, setCoverFile] = useState(null);
  const [digitalPdf, setDigitalPdf] = useState(null);
  const [previewPdf, setPreviewPdf] = useState(null);
  const [sampleStart, setSampleStart] = useState(1);
  const [sampleEnd, setSampleEnd] = useState(10);

  const load = async () => {
    const [bRes, cRes] = await Promise.all([
      adminDigitalBooksApi.list(),
      adminCategoriesApi.list(),
    ]);
    setBooks(bRes || []);
    setCategories(cRes || []);
  };

  useEffect(() => {
    load().catch((err) => showToast(err.message, 'error'));
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_DIGITAL_FORM);
    setCoverFile(null);
    setDigitalPdf(null);
    setPreviewPdf(null);
    setSampleStart(1);
    setSampleEnd(10);
    setModalOpen(true);
  };

  const openEdit = (book) => {
    const preview = Array.isArray(book.book_previews) ? book.book_previews[0] : book.book_previews;
    setEditingId(book.id);
    setForm({
      title: book.title || '',
      author: book.author || '',
      description: book.description || '',
      publisher: book.publisher || '',
      isbn: book.isbn || '',
      language: book.language || 'English',
      format: book.format || 'digital',
      category_id: book.category_id || '',
      price: book.digital_price ?? book.price ?? 299,
      digital_price: book.digital_price ?? book.price ?? 299,
      discount_percent: book.discount_percent || 0,
      is_published: Boolean(book.is_published),
    });
    setSampleStart(preview?.sample_start_page || 1);
    setSampleEnd(preview?.sample_end_page || 10);
    setCoverFile(null);
    setDigitalPdf(null);
    setPreviewPdf(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const digitalPrice = Number(form.digital_price || form.price || 0);
      const payload = {
        ...form,
        category_id: form.category_id || null,
        price: Number(form.price || digitalPrice),
        digital_price: digitalPrice,
        isbn: form.isbn || null,
      };

      const saved = editingId
        ? await adminProductsApi.update(editingId, payload)
        : await adminProductsApi.create(payload);

      if (coverFile) await adminProductsApi.uploadCover(saved.id, coverFile);
      if (digitalPdf) await adminProductsApi.uploadDigitalPdf(saved.id, digitalPdf);
      if (previewPdf) {
        await adminProductsApi.uploadPreview(saved.id, previewPdf, {
          sample_start_page: sampleStart,
          sample_end_page: sampleEnd,
        });
      }

      setModalOpen(false);
      await load();
      showToast(editingId ? 'Digital book updated!' : 'Digital book added!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl text-slate">
            Digital Books &amp; Previews
          </h1>
          <p className="text-sm text-slate-muted">
            Add digital books, upload private full PDFs, and configure sample preview pages.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> Add Digital Book
        </Button>
      </div>

      <DataTable
        columns={[
          { key: 'title', label: 'Book', render: (b) => <span className="font-bold">{b.title}</span> },
          { key: 'author', label: 'Author' },
          {
            key: 'digital_price',
            label: 'Digital Price',
            render: (b) => (b.digital_price ? formatCurrency(b.digital_price) : 'Uses base price'),
          },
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
          {
            key: 'actions',
            label: 'Actions',
            render: (b) => (
              <Button size="sm" variant="outline" onClick={() => openEdit(b)}>
                <Pencil className="w-3.5 h-3.5" /> Edit / Upload PDF
              </Button>
            ),
          },
        ]}
        rows={books}
        emptyMessage="No digital books added yet. Click 'Add Digital Book' to upload one."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Digital Book' : 'Add Digital Book'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Book Title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            <Input
              label="Author"
              required
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
            />
            <div>
              <label className="block text-sm font-medium text-slate mb-1.5">Category</label>
              <select
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
              >
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate mb-1.5">Format</label>
              <select
                value={form.format}
                onChange={(e) => setForm({ ...form, format: e.target.value })}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
              >
                <option value="digital">Digital Only</option>
                <option value="both">Both (Physical + Digital)</option>
              </select>
            </div>
            <Input
              label="Digital Price (₹)"
              type="number"
              step="0.01"
              required
              value={form.digital_price}
              onChange={(e) =>
                setForm({ ...form, digital_price: e.target.value, price: e.target.value })
              }
            />
            <Input
              label="Discount %"
              type="number"
              min="0"
              max="95"
              value={form.discount_percent}
              onChange={(e) => setForm({ ...form, discount_percent: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate mb-1.5">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-border bg-surface p-3 text-sm"
            />
          </div>

          <div className="rounded-xl bg-ivory p-4 space-y-3 border border-border">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-muted flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" /> Digital Book Files (Supabase Storage)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Cover Image</label>
                <input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files[0])} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Full Digital PDF (Private)</label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setDigitalPdf(e.target.files[0])}
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Sample Preview PDF (Public)</label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setPreviewPdf(e.target.files[0])}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="Sample Start"
                  type="number"
                  min="1"
                  value={sampleStart}
                  onChange={(e) => setSampleStart(e.target.value)}
                />
                <Input
                  label="Sample End"
                  type="number"
                  min="1"
                  value={sampleEnd}
                  onChange={(e) => setSampleEnd(e.target.value)}
                />
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
              className="accent-violet"
            />
            Publish immediately on storefront
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingId ? 'Save Changes' : 'Create Digital Book'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
