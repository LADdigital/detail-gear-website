import { ChevronDown } from 'lucide-react';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc' | 'name-desc';

interface ProductListingControlsProps {
  sort: SortOption;
  onSortChange: (sort: SortOption) => void;
  showOutOfStock: boolean;
  onShowOutOfStockChange: (show: boolean) => void;
}

export default function ProductListingControls({
  sort,
  onSortChange,
  showOutOfStock,
  onShowOutOfStockChange,
}: ProductListingControlsProps) {
  const sortOptions: { value: SortOption; label: string }[] = [
    { value: 'featured', label: 'Featured' },
    { value: 'price-asc', label: 'Price: Low to High' },
    { value: 'price-desc', label: 'Price: High to Low' },
    { value: 'name-asc', label: 'Name: A–Z' },
    { value: 'name-desc', label: 'Name: Z–A' },
  ];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={showOutOfStock}
          onChange={(e) => onShowOutOfStockChange(e.target.checked)}
          className="w-4 h-4 rounded border-gray-300 text-brand-navy focus:ring-brand-navy"
        />
        <span className="text-sm text-gray-700">Show out of stock items</span>
      </label>

      <div className="relative">
        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as SortOption)}
          className="appearance-none px-4 py-2 pr-10 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-navy focus:ring-offset-0 transition-colors"
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
      </div>
    </div>
  );
}
