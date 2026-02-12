import { useState, useEffect, useCallback } from 'react';
import { fetchCartInventory } from '../services/catalog';
import type { CartItem } from '../cart/CartContext';

export interface InventoryMap {
  [variationId: string]: number | null;
}

export function useCheckoutInventory(items: CartItem[]) {
  const [inventory, setInventory] = useState<InventoryMap>({});
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (items.length === 0) {
      setInventory({});
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const itemIds = [...new Set(items.map((i) => i.itemId))];
      const countMap = await fetchCartInventory(itemIds);

      const result: InventoryMap = {};
      for (const item of items) {
        if (countMap.has(item.variationId)) {
          result[item.variationId] = countMap.get(item.variationId)!;
        } else {
          result[item.variationId] = null;
        }
      }
      setInventory(result);
    } catch {
      const fallback: InventoryMap = {};
      for (const item of items) {
        fallback[item.variationId] = null;
      }
      setInventory(fallback);
    } finally {
      setLoading(false);
    }
  }, [items]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const getAvailable = (variationId: string): number | null => {
    return inventory[variationId] ?? null;
  };

  const isOutOfStock = (variationId: string): boolean => {
    const available = inventory[variationId];
    return available !== null && available !== undefined && available <= 0;
  };

  const exceedsStock = (variationId: string, quantity: number): boolean => {
    const available = inventory[variationId];
    if (available === null || available === undefined) return false;
    return quantity > available;
  };

  const hasAnyStockIssue = (cartItems: CartItem[]): boolean => {
    return cartItems.some(
      (item) => isOutOfStock(item.variationId) || exceedsStock(item.variationId, item.quantity)
    );
  };

  return {
    inventory,
    loading,
    refresh,
    getAvailable,
    isOutOfStock,
    exceedsStock,
    hasAnyStockIssue,
  };
}
