import { X } from 'lucide-react';

interface BrandFilterProps {
  brands: string[];
  selected: string[];
  onChange: (brands: string[]) => void;
}

export default function BrandFilter({ brands, selected, onChange }: BrandFilterProps) {
  if (brands.length === 0) return null;

  const toggle = (brand: string) => {
    if (selected.includes(brand)) {
      onChange(selected.filter((b) => b !== brand));
    } else {
      onChange([...selected, brand]);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium text-gray-500 mr-0.5">Brand:</span>
      {brands.map((brand) => {
        const active = selected.includes(brand);
        return (
          <button
            key={brand}
            onClick={() => toggle(brand)}
            className={`px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
              active
                ? 'bg-brand-red text-white active:bg-brand-red-dark'
                : 'border border-gray-200 text-brand-navy hover:border-brand-navy active:bg-gray-50'
            }`}
          >
            {brand}
          </button>
        );
      })}
      {selected.length > 0 && (
        <button
          onClick={() => onChange([])}
          className="inline-flex items-center gap-1 min-h-[44px] px-3 text-sm text-gray-400 hover:text-brand-red active:text-brand-red-dark transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          Clear
        </button>
      )}
    </div>
  );
}
