import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload } from 'lucide-react';
import { adminProductsApi, adminCategoriesApi } from '../../services/adminApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatCurrency } from '../../utils/format.js';
import { DataTable } from '../../components/tables/DataTable.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Modal } from '../../components/ui/Modal.jsx';

const EMPTY_FORM = {
  title: '',
  author: '',
  description: '',
  publisher: '',
  isbn: '',
  language: 'English',
  format: 'physical',
  category_id: '',
  price: 499,
  discount_percent: 0,
  digital_price: '',
  stock_quantity: 20,
  is_featured: false,
  is_bestseller: false,
  is_trending: false,
  is_published: true,
};

export function AdminProductsPage() {
  const { showToast } = useToast();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [coverFile, setCoverFile] = useState(null);
  const [galleryFiles, setGalleryFiles] = useState(null);
  const [previewPdf, setPreviewPdf] = useState(null);
  const [sampleStart, setSampleStart] = useState(1);
  const [sampleEnd, setSampleEnd] = useState(10);
  const [digitalPdf, setDigitalPdf] = useState(null);

  const load = async () => {
    const [bRes, cRes] = await Promise.all([adminProductsApi.list(), adminCategoriesApi.list()]);
    setBooks(bRes.data || []);
    setCategories(cRes || []);
  };

  useEffect(() => {
    load().catch((err) => showToast(err.message, 'error'));
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setCoverFile(null);
    setGalleryFiles(null);
    setPreviewPdf(null);
    setDigitalPdf(null);
    setModalOpen(true);
  };

  const openEdit = (book) => {
    setEditingId(book.id);
    setForm({
      title: book.title,
      author: book.author,
      description: book.description || '',
      publisher: book.publisher || '',
      isbn: book.isbn || '',
      language: book.language || 'English',
      format: book.format || 'physical',
      category_id: book.category_id || '',
      price: book.price,
      discount_percent: book.discount_percent || 0,
      digital_price: book.digital_price ?? '',
      stock_quantity: book.stock_quantity ?? 0,
      is_featured: Boolean(book.is_featured),
      is_bestseller: Boolean(book.is_bestseller),
      is_trending: Boolean(book.is_trending),
      is_published: Boolean(book.is_published),
    });
    setSampleStart(book.preview?.sample_start_page || 1);
    setSampleEnd(book.preview?.sample_end_page || 10);
    setCoverFile(null);
    setGalleryFiles(null);
    setPreviewPdf(null);
    setDigitalPdf(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        ...form,
        category_id: form.category_id || null,
        digital_price: form.digital_price === '' ? null : Number(form.digital_price),
        isbn: form.isbn || null,
      };

      const savedBook = editingId
        ? await adminProductsApi.update(editingId, payload)
        : await adminProductsApi.create(payload);

      if (coverFile) await adminProductsApi.uploadCover(savedBook.id, coverFile);
      if (galleryFiles?.length) await adminProductsApi.uploadGallery(savedBook.id, galleryFiles);
      if (previewPdf) {
        await adminProductsApi.uploadPreview(savedBook.id, previewPdf, {
          sample_start_page: sampleStart,
          sample_end_page: sampleEnd,
        });
      }
      if (digitalPdf) await adminProductsApi.uploadDigitalPdf(savedBook.id, digitalPdf);

      setModalOpen(false);
      await load();
      showToast(editingId ? 'Book updated!' : 'Book created!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (book) => {
    await adminProductsApi.update(book.id, { is_published: !book.is_published });
    await load();
    showToast(book.is_published ? 'Book unpublished.' : 'Book published.', 'info');
  };

  const handleDelete = async (id) => {
    await adminProductsApi.remove(id);
    await load();
    showToast('Book deleted.', 'info');
  };

  const columns = [
    {
      key: 'title',
      label: 'Book',
      render: (b) => (
        <div className="flex items-center gap-3">
          <img src={b.cover_url || ''} alt="" className="h-12 w-9 rounded bg-ivory-dark object-cover" />
          <div>
            <p className="font-bold text-slate">{b.title}</p>
            <p className="text-xs text-slate-muted">{b.author}</p>
          </div>
        </div>
      ),
    },
    { key: 'format', label: 'Format', render: (b) => <Badge className="capitalize">{b.format}</Badge> },
    { key: 'price', label: 'Price', render: (b) => formatCurrency(b.price) },
    { key: 'stock', label: 'Stock', render: (b) => b.stock_quantity },
    {
      key: 'status',
      label: 'Status',
      render: (b) => (
        <button type="button" onClick={() => handleTogglePublish(b)} className="cursor-pointer">
          <Badge tone={b.is_published ? 'success' : 'warning'}>
            {b.is_published ? 'Published' : 'Draft'}
          </Badge>
        </button>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (b) => (
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => openEdit(b)} className="p-1.5 text-violet hover:bg-lavender rounded-lg cursor-pointer">
            <Pencil className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => handleDelete(b.id)} className="p-1.5 text-coral hover:bg-coral/10 rounded-lg cursor-pointer">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-editorial text-3xl text-slate">Products (Books)</h1>
          <p className="text-sm text-slate-muted">Manage catalog, pricing, covers, previews, and digital PDFs.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> Add Book
        </Button>
      </div>

      <DataTable columns={columns} rows={books} emptyMessage="No books in catalog yet." />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Book' : 'Add New Book'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <Input label="Author" required value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
            <Input label="Publisher" value={form.publisher} onChange={(e) => setForm({ ...form, publisher: e.target.value })} />
            <Input label="ISBN" value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} />
            <div>
              <label className="block text-sm font-medium text-slate mb-1.5">Category</label>
              <select
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
              >
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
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
                <option value="physical">Physical</option>
                <option value="digital">Digital</option>
                <option value="both">Both</option>
              </select>
            </div>
            <Input label="Price (₹)" type="number" step="0.01" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            <Input label="Digital Price (₹)" type="number" step="0.01" value={form.digital_price} onChange={(e) => setForm({ ...form, digital_price: e.target.value })} />
            <Input label="Discount %" type="number" min="0" max="95" value={form.discount_percent} onChange={(e) => setForm({ ...form, discount_percent: e.target.value })} />
            <Input label="Stock Quantity" type="number" min="0" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} />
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

          <div className="flex flex-wrap gap-4 text-sm">
            {[
              ['is_published', 'Published'],
              ['is_featured', 'Featured'],
              ['is_bestseller', 'Bestseller'],
              ['is_trending', 'Trending'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                  className="accent-violet"
                />
                {label}
              </label>
            ))}
          </div>

          <div className="rounded-xl bg-ivory p-4 space-y-3 border border-border">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-muted flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" /> Supabase Storage Uploads
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Cover Image</label>
                <input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files[0])} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Gallery Images (Multiple)</label>
                <input type="file" accept="image/*" multiple onChange={(e) => setGalleryFiles(e.target.files)} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Sample Preview PDF</label>
                <input type="file" accept="application/pdf" onChange={(e) => setPreviewPdf(e.target.files[0])} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Full Digital PDF (Private Bucket)</label>
                <input type="file" accept="application/pdf" onChange={(e) => setDigitalPdf(e.target.files[0])} />
              </div>
              <Input label="Sample Start Page" type="number" min="1" value={sampleStart} onChange={(e) => setSampleStart(e.target.value)} />
              <Input label="Sample End Page" type="number" min="1" value={sampleEnd} onChange={(e) => setSampleEnd(e.target.value)} />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editingId ? 'Save Changes' : 'Create Book'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
