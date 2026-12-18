import { useEffect, useRef, useState } from 'react';
import { PageFlip } from 'page-flip';
import * as pdfjsLib from 'pdfjs-dist';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Loader2,
  BookOpen,
} from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export function BookReaderModal({
  open,
  onClose,
  title,
  author,
  pdfUrl,
  isPreview = true,
  sampleStartPage = 1,
  sampleEndPage = 10,
}) {
  const containerRef = useRef(null);
  const flipBookRef = useRef(null);
  const pageFlipInstanceRef = useRef(null);

  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Render PDF pages to images (restricted to sample range in preview mode)
  useEffect(() => {
    if (!open || !pdfUrl) return undefined;
    let cancelled = false;

    async function loadPdfPages() {
      try {
        setLoading(true);
        setError(null);
        setPages([]);
        setCurrentPage(1);

        const loadingTask = pdfjsLib.getDocument({ url: pdfUrl, withCredentials: false });
        const pdf = await loadingTask.promise;

        const start = isPreview ? Math.max(1, sampleStartPage) : 1;
        const end = isPreview ? Math.min(pdf.numPages, sampleEndPage) : pdf.numPages;

        const rendered = [];
        for (let pageNum = start; pageNum <= end; pageNum += 1) {
          if (cancelled) return;
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale: 1.5 });
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          canvas.width = viewport.width;
          canvas.height = viewport.height;

          await page.render({ canvasContext: ctx, viewport }).promise;
          rendered.push({
            pageNumber: pageNum,
            dataUrl: canvas.toDataURL('image/jpeg', 0.92),
          });
        }

        if (!cancelled) {
          setPages(rendered);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load book pages.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPdfPages();
    return () => {
      cancelled = true;
    };
  }, [open, pdfUrl, isPreview, sampleStartPage, sampleEndPage]);

  // Initialize StPageFlip once pages are rendered
  useEffect(() => {
    if (!open || pages.length === 0 || !flipBookRef.current) return undefined;

    if (pageFlipInstanceRef.current) {
      pageFlipInstanceRef.current.destroy();
      pageFlipInstanceRef.current = null;
    }

    const pageFlip = new PageFlip(flipBookRef.current, {
      width: 440,
      height: 600,
      size: 'stretch',
      minWidth: 280,
      maxWidth: 520,
      minHeight: 380,
      maxHeight: 720,
      maxShadowOpacity: 0.45,
      showCover: false,
      mobileScrollSupport: true,
      useMouseEvents: true,
    });

    const pageElements = flipBookRef.current.querySelectorAll('.book-flip-page');
    if (pageElements.length > 0) {
      pageFlip.loadFromHTML(pageElements);
      pageFlip.on('flip', (e) => {
        setCurrentPage((e.data || 0) + 1);
      });
    }

    pageFlipInstanceRef.current = pageFlip;

    return () => {
      if (pageFlipInstanceRef.current) {
        pageFlipInstanceRef.current.destroy();
        pageFlipInstanceRef.current = null;
      }
    };
  }, [open, pages]);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  if (!open) return null;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex flex-col bg-slate text-white select-none"
    >
      {/* Top reader toolbar */}
      <header className="flex items-center justify-between border-b border-white/10 bg-slate/95 px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet text-white">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-white truncate">{title}</h2>
            <p className="text-xs text-white/70 truncate">
              {author} {isPreview ? '• Sample Preview' : '• Digital Edition'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
            className="rounded-lg p-2 hover:bg-white/10 cursor-pointer"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-medium w-12 text-center">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
            className="rounded-lg p-2 hover:bg-white/10 cursor-pointer"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-lg p-2 hover:bg-white/10 cursor-pointer"
            title="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ml-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-coral transition-colors cursor-pointer flex items-center gap-1"
          >
            <X className="w-4 h-4" /> Close
          </button>
        </div>
      </header>

      {/* Main spread area */}
      <div className="flex-1 flex items-center justify-center overflow-auto p-4 sm:p-8">
        {loading && (
          <div className="flex flex-col items-center gap-3 text-white/80">
            <Loader2 className="w-8 h-8 animate-spin text-lavender" />
            <p className="text-sm">Preparing pages for reading...</p>
          </div>
        )}

        {error && !loading && (
          <div className="max-w-md rounded-2xl bg-white/10 p-6 text-center">
            <p className="text-sm text-coral font-semibold mb-2">Could not open reader</p>
            <p className="text-xs text-white/75">{error}</p>
          </div>
        )}

        {!loading && !error && pages.length > 0 && (
          <div
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            className="transition-transform duration-200 flex items-center justify-center w-full max-w-5xl"
          >
            <div ref={flipBookRef} className="shadow-2xl">
              {pages.map((p) => (
                <div
                  key={p.pageNumber}
                  className="book-flip-page bg-ivory flex items-center justify-center overflow-hidden border border-slate/10"
                >
                  <img
                    src={p.dataUrl}
                    alt={`Page ${p.pageNumber}`}
                    className="h-full w-full object-contain pointer-events-none"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom controls */}
      <footer className="flex items-center justify-between border-t border-white/10 bg-slate/95 px-6 py-3">
        <button
          type="button"
          onClick={() => pageFlipInstanceRef.current?.flipPrev()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold hover:bg-violet transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> Previous
        </button>

        <div className="text-xs font-medium text-white/80">
          Page <span className="font-bold text-white">{currentPage}</span> of{' '}
          <span className="font-bold text-white">{pages.length}</span>
          {isPreview && <span className="ml-2 text-mint">(Sample Preview)</span>}
        </div>

        <button
          type="button"
          onClick={() => pageFlipInstanceRef.current?.flipNext()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold hover:bg-violet transition-colors cursor-pointer"
        >
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
}
