import { useState } from 'react';
import { BookOpen } from 'lucide-react';

export function ProductGallery({ coverUrl, images = [], title }) {
  const allImages = [
    ...(coverUrl ? [{ id: 'cover', image_url: coverUrl, alt_text: title }] : []),
    ...images,
  ];
  const [activeIndex, setActiveIndex] = useState(0);
  const current = allImages[activeIndex];

  return (
    <div className="flex flex-col gap-3">
      <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl border border-slate/10 bg-white shadow-sm">
        {current ? (
          <img
            src={current.image_url}
            alt={current.alt_text || title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-lavender to-mint/40 p-6 text-center">
            <BookOpen className="w-16 h-16 text-violet mb-3" />
            <p className="font-editorial text-xl text-slate">{title}</p>
          </div>
        )}
      </div>

      {allImages.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {allImages.map((img, idx) => (
            <button
              key={img.id || idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`h-16 w-12 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer transition-all ${
                idx === activeIndex ? 'border-violet' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <img src={img.image_url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
