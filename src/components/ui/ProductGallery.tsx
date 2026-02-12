import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ProductGalleryProps {
  images: string[];
  name: string;
}

const PLACEHOLDER_IMAGE = '/detail_gear_png_08:05.png';

export default function ProductGallery({ images, name }: ProductGalleryProps) {
  const [active, setActive] = useState(0);
  const displayImages = images.length > 0 ? images : [PLACEHOLDER_IMAGE];

  return (
    <div className="space-y-4">
      <div className="relative aspect-square bg-gray-100 rounded-xl overflow-hidden">
        <img
          src={displayImages[active]}
          alt={`${name} - Image ${active + 1}`}
          className="w-full h-full object-cover"
        />
        {displayImages.length > 1 && (
          <>
            <button
              onClick={() => setActive((prev) => (prev > 0 ? prev - 1 : displayImages.length - 1))}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/90 rounded-full flex items-center justify-center shadow-md hover:bg-white active:bg-gray-50 transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-brand-navy" />
            </button>
            <button
              onClick={() => setActive((prev) => (prev < displayImages.length - 1 ? prev + 1 : 0))}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/90 rounded-full flex items-center justify-center shadow-md hover:bg-white active:bg-gray-50 transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-brand-navy" />
            </button>
          </>
        )}
      </div>
      {displayImages.length > 1 && (
        <div className="flex gap-3">
          {displayImages.map((img, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-colors ${
                i === active ? 'border-brand-red' : 'border-transparent hover:border-gray-300'
              }`}
            >
              <img src={img} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
