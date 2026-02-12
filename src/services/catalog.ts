export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  image: string;
  description: string;
  variants?: string[];
  brands?: string[];
  isInStock: boolean;
  totalInventory: number;
}

export interface CatalogVariation {
  id: string;
  name: string;
  price: number;
  inventoryStatus?: InventoryStatus;
  inventoryQuantity?: number;
}

export interface CatalogItem {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  categories: string[];
  price: number;
  variations: CatalogVariation[];
  totalInventory?: number;
}

export interface CatalogCategory {
  id: string;
  name: string;
}

interface CatalogResponse {
  items: CatalogItem[];
  categories: CatalogCategory[];
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

const PLACEHOLDER_IMAGE = '/detail_gear_png_08:05.png';

export async function fetchCatalog(): Promise<CatalogResponse> {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/catalog`, {
    headers: {
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Catalog request failed (${res.status})`);
  }

  return res.json();
}

const BRAND_PREFIX = 'Brand:';
const HIDDEN_CATEGORIES = new Set(['lad digital', 'lad digital services', 'lad']);

function isHiddenCategory(categoryName: string): boolean {
  return HIDDEN_CATEGORIES.has(categoryName.toLowerCase().trim());
}

export function catalogItemToProduct(item: CatalogItem): Product | null {
  const brands: string[] = [];
  const regularCategories: string[] = [];

  for (const cat of item.categories) {
    if (cat.startsWith(BRAND_PREFIX)) {
      brands.push(cat.slice(BRAND_PREFIX.length).trim());
    } else if (!isHiddenCategory(cat)) {
      regularCategories.push(cat);
    }
  }

  const categorySlug = (regularCategories[0] || 'uncategorized').toLowerCase();

  if (categorySlug === 'uncategorized' && item.categories.length > 0 && item.categories.every((cat) => isHiddenCategory(cat))) {
    return null;
  }

  const totalInventory = item.totalInventory ?? 0;
  const isInStock = totalInventory > 0;

  return {
    id: item.id,
    name: item.name,
    description: item.description,
    image: item.imageUrl || PLACEHOLDER_IMAGE,
    price: item.price,
    category: categorySlug,
    variants: item.variations.length > 1
      ? item.variations.map((v) => v.name)
      : undefined,
    brands: brands.length > 0 ? brands : undefined,
    isInStock,
    totalInventory,
  };
}

export function catalogToProducts(items: CatalogItem[]): Product[] {
  return items
    .map(catalogItemToProduct)
    .filter((p): p is Product => p !== null);
}

export type InventoryStatus = 'IN_STOCK' | 'LOW' | 'OUT';

export interface ItemVariation {
  variationId: string;
  variationName: string;
  price: { amount: number; currency: string };
  inventoryStatus: InventoryStatus;
  inventoryCount?: number;
}

export interface ItemDetail {
  id: string;
  name: string;
  description: string;
  categories: string[];
  images: string[];
  variations: ItemVariation[];
}

export async function fetchCartInventory(
  itemIds: string[]
): Promise<Map<string, number>> {
  const unique = [...new Set(itemIds)];
  const results = await Promise.allSettled(unique.map(fetchCatalogItem));
  const map = new Map<string, number>();
  for (const result of results) {
    if (result.status === 'fulfilled') {
      for (const v of result.value.variations) {
        if (v.inventoryCount !== undefined) {
          map.set(v.variationId, v.inventoryCount);
        }
      }
    }
  }
  return map;
}

export async function fetchCatalogItem(id: string): Promise<ItemDetail> {
  const res = await fetch(
    `${SUPABASE_URL}/functions/v1/catalog-item?id=${encodeURIComponent(id)}`,
    {
      headers: {
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
    }
  );

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Item request failed (${res.status})`);
  }

  return res.json();
}
