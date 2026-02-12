import { useState, useMemo } from 'react';
import { Search, Loader2 } from 'lucide-react';
import ProductGrid from '../components/ui/ProductGrid';
import BrandFilter from '../components/ui/BrandFilter';
import ProductListingControls, { type SortOption } from '../components/ui/ProductListingControls';
import { useCatalog } from '../services/useCatalog';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [sort, setSort] = useState<SortOption>('featured');
  const [showOutOfStock, setShowOutOfStock] = useState(false);
  const { products, loading, error } = useCatalog();

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!q) return [];
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.brands?.some((b) => b.toLowerCase().includes(q))
    );
  }, [products, q]);

  const brandsInResults = useMemo(() => {
    const set = new Set<string>();
    results.forEach((p) => p.brands?.forEach((b) => set.add(b)));
    return Array.from(set).sort();
  }, [results]);

  const filtered = useMemo(() => {
    let result = results;

    if (!showOutOfStock) {
      result = result.filter((p) => p.isInStock);
    }

    if (selectedBrands.length > 0) {
      result = result.filter((p) =>
        p.brands?.some((b) => selectedBrands.includes(b))
      );
    }

    if (sort === 'price-asc') {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sort === 'price-desc') {
      result = [...result].sort((a, b) => b.price - a.price);
    } else if (sort === 'name-asc') {
      result = [...result].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'name-desc') {
      result = [...result].sort((a, b) => b.name.localeCompare(a.name));
    }

    return result;
  }, [results, selectedBrands, showOutOfStock, sort]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      <div className="max-w-2xl mx-auto mb-12">
        <h1 className="text-center">Search Products</h1>
        <div className="relative mt-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedBrands([]);
            }}
            placeholder="Search for products or brands..."
            className="w-full pl-12 pr-4 py-3.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-brand-red text-sm"
            autoFocus
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      ) : error ? (
        <div className="text-center py-12 text-red-500 text-sm">{error}</div>
      ) : query.trim() ? (
        <div>
          {brandsInResults.length > 0 && (
            <div className="mb-6">
              <BrandFilter
                brands={brandsInResults}
                selected={selectedBrands}
                onChange={setSelectedBrands}
              />
            </div>
          )}
          <p className="text-sm text-gray-500 mb-6">
            {filtered.length} result{filtered.length !== 1 ? 's' : ''} for "{query}"
          </p>
          <ProductListingControls
            sort={sort}
            onSortChange={setSort}
            showOutOfStock={showOutOfStock}
            onShowOutOfStockChange={setShowOutOfStock}
          />
          <ProductGrid products={filtered} emptyMessage="No products found." />
        </div>
      ) : (
        <div className="text-center py-12 text-gray-400 text-sm">
          Start typing to search products.
        </div>
      )}
    </div>
  );
}
