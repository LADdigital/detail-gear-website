import { useState, useEffect } from 'react';
import { fetchCatalogItem, type ItemDetail } from './catalog';

interface UseProductDetailResult {
  item: ItemDetail | null;
  loading: boolean;
  error: string | null;
}

export function useProductDetail(id: string | undefined): UseProductDetailResult {
  const [item, setItem] = useState<ItemDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      setError('No product ID provided');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setItem(null);

    fetchCatalogItem(id)
      .then((data) => {
        if (!cancelled) {
          setItem(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load product');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  return { item, loading, error };
}
