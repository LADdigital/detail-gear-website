import { MapPin } from 'lucide-react';

interface MapLinkProps {
  address: string;
  mapsUrl: string;
  children?: React.ReactNode;
  variant?: 'button' | 'inline' | 'text';
}

export default function MapLink({
  address,
  mapsUrl,
  children,
  variant = 'inline',
}: MapLinkProps) {
  if (variant === 'button') {
    return (
      <a
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-medium transition-colors"
      >
        <MapPin className="w-4 h-4" />
        Get Directions
      </a>
    );
  }

  if (variant === 'text') {
    return (
      <a
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-600 hover:text-blue-800 hover:underline transition-colors"
      >
        {children || address}
      </a>
    );
  }

  return (
    <a
      href={mapsUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="text-gray-700 hover:text-blue-600 transition-colors"
    >
      {children || address}
    </a>
  );
}
