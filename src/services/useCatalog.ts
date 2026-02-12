import { useState, useEffect } from 'react';
import type { Product } from './catalog';
import { fetchCatalog, catalogToProducts } from './catalog';

export interface NavCategory {
  slug: string;
  name: string;
}

interface UseCatalogResult {
  products: Product[];
  categories: NavCategory[];
  loading: boolean;
  error: string | null;
}

interface CacheEntry {
  products: Product[];
  categories: NavCategory[];
  timestamp: number;
}

const HIDDEN_CATEGORIES = new Set(['lad digital', 'lad digital services', 'lad']);
const CACHE_TTL = 5 * 60 * 1000;

let cached: CacheEntry | null = null;
let pendingFetch: Promise<CacheEntry> | null = null;

function deriveCategories(products: Product[]): NavCategory[] {
  const seen = new Map<string, string>();
  for (const p of products) {
    if (p.category && p.category !== 'uncategorized' && !seen.has(p.category)) {
      const name = p.category.charAt(0).toUpperCase() + p.category.slice(1);
      if (!HIDDEN_CATEGORIES.has(p.category.toLowerCase())) {
        seen.set(p.category, name);
      }
    }
  }
  return Array.from(seen, ([slug, name]) => ({ slug, name }));
}

function isCacheValid(): boolean {
  return !!cached && Date.now() - cached.timestamp < CACHE_TTL;
}

function doFetch(): Promise<CacheEntry> {
  if (pendingFetch) return pendingFetch;

  pendingFetch = fetchCatalog()
    .then((data) => {
      const products = catalogToProducts(data.items);
      const categories = deriveCategories(products);
      const entry: CacheEntry = { products, categories, timestamp: Date.now() };
      cached = entry;
      pendingFetch = null;
      return entry;
    })
    .catch((err) => {
      pendingFetch = null;
      throw err;
    });

  return pendingFetch;
}

export function useCatalog(): UseCatalogResult {
  const [products, setProducts] = useState<Product[]>(cached?.products ?? []);
  const [categories, setCategories] = useState<NavCategory[]>(cached?.categories ?? []);
  const [loading, setLoading] = useState(!isCacheValid());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isCacheValid()) {
      setProducts(cached!.products);
      setCategories(cached!.categories);
      setLoading(false);
      return;
    }

    let cancelled = false;

    doFetch()
      .then((entry) => {
        if (!cancelled) {
          setProducts(entry.products);
          setCategories(entry.categories);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load products');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { products, categories, loading, error };
}
