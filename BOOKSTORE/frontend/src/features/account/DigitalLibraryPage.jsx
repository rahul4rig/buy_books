import { useEffect, useState } from 'react';
import { BookOpen, Library } from 'lucide-react';
import { digitalApi } from '../../services/storeApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate } from '../../utils/format.js';
import { Button } from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/feedback/EmptyState.jsx';
import { BookReaderModal } from '../reader/BookReaderModal.jsx';

export function DigitalLibraryPage() {
  const { showToast } = useToast();
  const [library, setLibrary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeBook, setActiveBook] = useState(null);

  useEffect(() => {
    digitalApi
      .getLibrary()
      .then(setLibrary)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleRead = async (book) => {
    try {
      const res = await digitalApi.getSignedReadUrl(book.id);
      setActiveBook({
        title: res.title,
        author: res.author,
        signedUrl: res.signedUrl,
      });
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <div className="h-48 rounded-2xl skeleton-shimmer" />;

  return (
    <div className="space-y-5">
      <h1 className="font-editorial text-2xl text-slate">My Digital Library</h1>
      {library.length === 0 ? (
        <EmptyState
          icon={Library}
          title="No digital books yet"
          description="Purchased digital editions unlock here for instant reading."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {library.map((entry) => {
            const book = entry.book || {};
            return (
              <div
                key={entry.id}
                className="rounded-2xl border border-slate/10 bg-white p-4 flex flex-col gap-3"
              >
                <div className="aspect-[3/4] rounded-xl overflow-hidden bg-ivory-dark">
                  {book.cover_url ? (
                    <img src={book.cover_url} alt={book.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-lavender">
                      <BookOpen className="w-10 h-10 text-violet" />
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-slate truncate">{book.title}</h3>
                  <p className="text-xs text-slate-muted">{book.author}</p>
                  <p className="text-[11px] text-slate-muted mt-1">
                    Added {formatDate(entry.granted_at)}
                  </p>
                </div>
                <Button onClick={() => handleRead(book)} className="mt-auto w-full">
                  <BookOpen className="w-4 h-4" /> Read Now
                </Button>
              </div>
            );
          })}
        </div>
      )}

      <BookReaderModal
        open={Boolean(activeBook)}
        onClose={() => setActiveBook(null)}
        title={activeBook?.title}
        author={activeBook?.author}
        pdfUrl={activeBook?.signedUrl}
        isPreview={false}
      />
    </div>
  );
}
