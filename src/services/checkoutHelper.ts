import type { CartItem } from '../cart/CartContext';
import { calculateDiscountedPrice, getProductCategory } from '../lib/discounts';
import type { BusinessAccount } from '../lib/supabase';

export interface CheckoutCalculation {
  subtotal: number;
  discountTotal: number;
  total: number;
}

export function calculateCheckoutTotals(
  items: CartItem[],
  businessAccount: BusinessAccount | null
): CheckoutCalculation {
  let subtotal = 0;
  let discountTotal = 0;

  items.forEach((item) => {
    const itemSubtotal = item.unitPrice * item.quantity;
    subtotal += itemSubtotal;

    if (businessAccount) {
      const category = getProductCategory(item.itemId, item);
      const discountInfo = calculateDiscountedPrice(
        item.unitPrice,
        category,
        businessAccount,
        undefined
      );
      const itemDiscount = (item.unitPrice - discountInfo.discountedPrice) * item.quantity;
      discountTotal += itemDiscount;
    }
  });

  const total = subtotal - discountTotal;

  return {
    subtotal,
    discountTotal,
    total,
  };
}

export function formatLineItemsForCheckout(items: CartItem[]) {
  return items.map((item) => ({
    name: item.variantName ? `${item.name} - ${item.variantName}` : item.name,
    quantity: item.quantity,
    priceCents: Math.round(item.unitPrice * 100),
  }));
}
