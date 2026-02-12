import { Link } from 'react-router-dom';
import { Droplets, Armchair, Wrench, Star, Grid3x3, Tag, type LucideIcon } from 'lucide-react';
import type { NavCategory } from '../../services/useCatalog';

const ICONS: Record<string, LucideIcon> = {
  exterior: Droplets,
  interior: Armchair,
  tools: Wrench,
  accessories: Star,
  polishers: Wrench,
  chemicals: Droplets,
  all: Grid3x3,
};

const GUARANTEED_CATEGORIES: NavCategory[] = [
  { slug: 'exterior', name: 'Exterior' },
  { slug: 'interior', name: 'Interior' },
  { slug: 'tools', name: 'Tools' },
  { slug: 'accessories', name: 'Accessories' },
];

interface CategoryNavProps {
  categories: NavCategory[];
  loading?: boolean;
}

export default function CategoryNav({ categories, loading }: CategoryNavProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="card p-6 text-center">
            <div className="w-14 h-14 rounded-full skeleton mx-auto mb-3" />
            <div className="skeleton h-4 w-20 mx-auto mb-1 rounded" />
          </div>
        ))}
      </div>
    );
  }

  // Merge catalog categories with guaranteed categories, ensuring Interior and Accessories always appear
  const mergedCategories = new Map<string, NavCategory>();

  // Add all guaranteed categories first
  GUARANTEED_CATEGORIES.forEach(cat => {
    mergedCategories.set(cat.slug, cat);
  });

  // Add/override with catalog categories
  categories.forEach(cat => {
    mergedCategories.set(cat.slug, cat);
  });

  // Convert back to array, sorted to ensure consistent order
  const displayCategories = Array.from(mergedCategories.values()).sort((a, b) => {
    const order = ['exterior', 'interior', 'tools', 'accessories'];
    const aIndex = order.indexOf(a.slug);
    const bIndex = order.indexOf(b.slug);
    if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
    if (aIndex !== -1) return -1;
    if (bIndex !== -1) return 1;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
      <Link
        to="/shop"
        className="card group p-6 text-center hover:border-brand-red/30"
      >
        <div className="w-14 h-14 rounded-full bg-brand-cream flex items-center justify-center mx-auto mb-3 group-hover:bg-brand-red/10 transition-colors">
          <Grid3x3 className="w-6 h-6 text-brand-red" />
        </div>
        <h3 className="text-sm font-semibold text-brand-navy group-hover:text-brand-red transition-colors">
          All Products
        </h3>
      </Link>
      {displayCategories.map((cat) => {
        const Icon = ICONS[cat.slug] || Tag;
        return (
          <Link
            key={cat.slug}
            to={`/shop/${cat.slug}`}
            className="card group p-6 text-center hover:border-brand-red/30"
          >
            <div className="w-14 h-14 rounded-full bg-brand-cream flex items-center justify-center mx-auto mb-3 group-hover:bg-brand-red/10 transition-colors">
              <Icon className="w-6 h-6 text-brand-red" />
            </div>
            <h3 className="text-sm font-semibold text-brand-navy group-hover:text-brand-red transition-colors">
              {cat.name}
            </h3>
          </Link>
        );
      })}
    </div>
  );
}
