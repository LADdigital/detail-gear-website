import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import ProductGrid from '../components/ui/ProductGrid';
import BrandFilter from '../components/ui/BrandFilter';
import ProductListingControls, { type SortOption } from '../components/ui/ProductListingControls';
import { ProductGridSkeleton } from '../components/ui/LoadingSkeleton';
import { useCatalog, type NavCategory } from '../services/useCatalog';

const GUARANTEED_CATEGORIES: NavCategory[] = [
  { slug: 'exterior', name: 'Exterior' },
  { slug: 'interior', name: 'Interior' },
  { slug: 'tools', name: 'Tools' },
  { slug: 'accessories', name: 'Accessories' },
];

export default function ShopPage() {
  const { products, categories, loading, error } = useCatalog();
  const [searchParams, setSearchParams] = useSearchParams();

  const selectedBrands = useMemo(
    () => searchParams.get('brands')?.split(',').filter(Boolean) || [],
    [searchParams]
  );

  const sort = useMemo(
    () => (searchParams.get('sort') as SortOption) || 'featured',
    [searchParams]
  );

  const showOutOfStock = useMemo(
    () => searchParams.get('outOfStock') === 'true',
    [searchParams]
  );

  const setSelectedBrands = (brands: string[]) => {
    const next = new URLSearchParams(searchParams);
    if (brands.length > 0) {
      next.set('brands', brands.join(','));
    } else {
      next.delete('brands');
    }
    setSearchParams(next, { replace: true });
  };

  const setSort = (sortOption: SortOption) => {
    const next = new URLSearchParams(searchParams);
    if (sortOption !== 'featured') {
      next.set('sort', sortOption);
    } else {
      next.delete('sort');
    }
    setSearchParams(next, { replace: true });
  };

  const setShowOutOfStock = (show: boolean) => {
    const next = new URLSearchParams(searchParams);
    if (show) {
      next.set('outOfStock', 'true');
    } else {
      next.delete('outOfStock');
    }
    setSearchParams(next, { replace: true });
  };

  const allBrands = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.brands?.forEach((b) => set.add(b)));
    return Array.from(set).sort();
  }, [products]);

  const filtered = useMemo(() => {
    let result = products;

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
  }, [products, selectedBrands, showOutOfStock, sort]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      <div className="mb-10">
        <h1>All Products</h1>
        <p className="text-gray-500 mt-2">Browse our full collection of detailing supplies</p>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <Link
          to="/shop"
          className="px-4 py-2 text-sm font-medium rounded-lg bg-brand-navy text-white"
        >
          All
        </Link>
        {(categories.length > 0 ? categories : GUARANTEED_CATEGORIES).map((cat) => (
          <Link
            key={cat.slug}
            to={`/shop/${cat.slug}`}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-200 text-brand-navy hover:border-brand-navy transition-colors"
          >
            {cat.name}
          </Link>
        ))}
      </div>

      {allBrands.length > 0 && (
        <div className="mb-8">
          <BrandFilter
            brands={allBrands}
            selected={selectedBrands}
            onChange={setSelectedBrands}
          />
        </div>
      )}

      {loading && <ProductGridSkeleton count={8} />}

      {error && (
        <div className="text-center py-16 px-4">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-brand-red" />
          </div>
          <p className="text-gray-700 font-medium mb-1">Unable to load products</p>
          <p className="text-gray-500 text-sm">{error}</p>
        </div>
      )}

      {!loading && !error && (
        <>
          {(selectedBrands.length > 0 || showOutOfStock || sort !== 'featured') && (
            <p className="text-sm text-gray-500 mb-4">
              {filtered.length} product{filtered.length !== 1 ? 's' : ''}
            </p>
          )}
          <ProductListingControls
            sort={sort}
            onSortChange={setSort}
            showOutOfStock={showOutOfStock}
            onShowOutOfStockChange={setShowOutOfStock}
          />
          <ProductGrid products={filtered} />
        </>
      )}
    </div>
  );
}
