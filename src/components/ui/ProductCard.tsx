import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import type { Product } from '../../services/catalog';
import { useBusinessDiscounts } from '../../hooks/useBusinessDiscounts';
import { calculateDiscountedPrice, getProductCategory } from '../../lib/discounts';
import { PricingDisplay } from './PricingDisplay';

export default function ProductCard({ product }: { product: Product }) {
  const { businessAccount } = useBusinessDiscounts();
  const [discountInfo, setDiscountInfo] = useState(() => {
    const category = getProductCategory(product.id, product);
    return calculateDiscountedPrice(product.price, category, businessAccount);
  });

  useEffect(() => {
    const category = getProductCategory(product.id, product);
    const newDiscountInfo = calculateDiscountedPrice(product.price, category, businessAccount);
    setDiscountInfo(newDiscountInfo);
  }, [businessAccount, product.id, product.price]);

  return (
    <Link to={`/product/${product.id}`} className="card group overflow-hidden">
      <div className="aspect-square overflow-hidden bg-gray-100 relative">
        <img
          src={product.image}
          alt={product.name}
          className={`w-full h-full object-cover transition-transform duration-300 ${
            product.isInStock ? 'group-hover:scale-105' : 'opacity-60'
          }`}
        />
        {product.brands && product.brands.length > 0 && (
          <div className="absolute top-2 right-2 bg-white bg-opacity-90 rounded-lg px-2 py-1.5 shadow-sm">
            <p className="text-xs font-semibold text-gray-700 truncate max-w-[120px]">
              {product.brands[0]}
            </p>
          </div>
        )}
        {!product.isInStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-20">
            <div className="text-white font-semibold text-sm text-center px-4">
              Out of stock
            </div>
          </div>
        )}
      </div>
      <div className="p-4 flex flex-col gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-gray-500">
          {product.category}
        </p>
        <h3 className="text-sm font-semibold text-brand-navy leading-snug group-hover:text-brand-red transition-colors line-clamp-2">
          {product.name}
        </h3>
        <div className="mt-auto">
          <PricingDisplay discountInfo={discountInfo} variant="card" />
        </div>
      </div>
    </Link>
  );
}
