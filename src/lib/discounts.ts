import { supabase, BusinessAccount } from './supabase';

export type ProductCategory = 'chemicals' | 'tools' | 'polishers' | 'other';

export interface DiscountInfo {
  discountedPrice: number;
  discountPercentage: number;
  discountAmount: number;
  originalPrice: number;
  isEligible: boolean;
  exclusionReason?: string;
}

const EXCLUDED_BRANDS: Record<ProductCategory, string[]> = {
  chemicals: ['koch chemie'],
  tools: ['polisher'],
  polishers: [],
  other: [],
};

export async function getBusinessAccountDiscounts(userId?: string): Promise<BusinessAccount | null> {
  if (!userId) return null;

  try {
    const { data, error } = await supabase
      .from('business_accounts')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .maybeSingle();

    if (error) throw error;
    return data;
  } catch (err) {
    console.error('Error fetching business account:', err);
    return null;
  }
}

export function getProductCategory(productId: string, productData?: any): ProductCategory {
  if (productData?.category) {
    const category = productData.category.toLowerCase();
    if (category.includes('chemical')) return 'chemicals';
    if (category.includes('polisher')) return 'polishers';
    if (category.includes('tool') || category.includes('microfiber')) return 'tools';
  }
  return 'other';
}

export function isExcludedBrand(brand: string | undefined, category: ProductCategory): boolean {
  if (!brand) return false;
  const brandLower = brand.toLowerCase();
  return EXCLUDED_BRANDS[category].some(excluded =>
    brandLower.includes(excluded.toLowerCase())
  );
}

export function calculateDiscountedPrice(
  originalPrice: number,
  category: ProductCategory,
  businessAccount: BusinessAccount | null,
  brand?: string
): DiscountInfo {
  if (!businessAccount) {
    return {
      discountedPrice: originalPrice,
      discountPercentage: 0,
      discountAmount: 0,
      originalPrice,
      isEligible: false,
    };
  }

  if (isExcludedBrand(brand, category)) {
    return {
      discountedPrice: originalPrice,
      discountPercentage: 0,
      discountAmount: 0,
      originalPrice,
      isEligible: false,
      exclusionReason: `Not eligible for business discount`,
    };
  }

  let discountPercentage = 0;

  if (category === 'chemicals') {
    discountPercentage = businessAccount.discount_chemicals;
  } else if (category === 'polishers') {
    discountPercentage = businessAccount.discount_polishers;
  } else if (category === 'tools') {
    discountPercentage = businessAccount.discount_tools;
  }

  const discountAmount = Math.round((originalPrice * discountPercentage) / 100);
  const discountedPrice = Math.max(0, originalPrice - discountAmount);

  return {
    discountedPrice,
    discountPercentage,
    discountAmount,
    originalPrice,
    isEligible: discountPercentage > 0,
  };
}

export function applyDiscountsToLineItems(
  lineItems: any[],
  businessAccount: BusinessAccount | null
): any[] {
  if (!businessAccount) return lineItems;

  return lineItems.map((item) => {
    const category = getProductCategory(item.id, item);
    const discountInfo = calculateDiscountedPrice(item.price, category, businessAccount, item.brand);

    return {
      ...item,
      originalPrice: item.price,
      price: discountInfo.discountedPrice,
      discount: discountInfo.discountAmount,
      discountPercentage: discountInfo.discountPercentage,
      isEligible: discountInfo.isEligible,
      exclusionReason: discountInfo.exclusionReason,
    };
  });
}
