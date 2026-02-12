import React from 'react';
import { DiscountInfo } from '../../lib/discounts';

interface PricingDisplayProps {
  discountInfo: DiscountInfo;
  variant?: 'card' | 'detail' | 'inline' | 'cart';
  showBadge?: boolean;
}

export function PricingDisplay({
  discountInfo,
  variant = 'card',
  showBadge = true,
}: PricingDisplayProps) {
  const hasDiscount = discountInfo.isEligible && discountInfo.discountPercentage > 0;

  if (variant === 'card') {
    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-red-600">
            ${discountInfo.discountedPrice.toFixed(2)}
          </span>
          {hasDiscount && (
            <span className="text-xs font-semibold px-2 py-1 bg-blue-100 text-blue-700 rounded-full">
              Business
            </span>
          )}
        </div>
        {hasDiscount && (
          <span className="text-sm text-gray-500 line-through">
            ${discountInfo.originalPrice.toFixed(2)}
          </span>
        )}
        {discountInfo.exclusionReason && (
          <span className="text-xs text-gray-600 italic">
            {discountInfo.exclusionReason}
          </span>
        )}
      </div>
    );
  }

  if (variant === 'detail') {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline gap-3">
          <span className="text-3xl font-bold text-red-600">
            ${discountInfo.discountedPrice.toFixed(2)}
          </span>
          {hasDiscount && (
            <span className="text-lg text-gray-500 line-through">
              ${discountInfo.originalPrice.toFixed(2)}
            </span>
          )}
        </div>
        {hasDiscount && (
          <div className="flex items-center gap-2">
            <div className="text-sm font-medium text-green-700 bg-green-50 px-3 py-1 rounded">
              Business Discount Applied • Save ${discountInfo.discountAmount.toFixed(2)} ({discountInfo.discountPercentage}% off)
            </div>
          </div>
        )}
        {discountInfo.exclusionReason && (
          <div className="text-sm text-gray-600 bg-gray-50 px-3 py-2 rounded border border-gray-200">
            ℹ {discountInfo.exclusionReason}
          </div>
        )}
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div className="flex items-center gap-2">
        <span className="font-semibold text-gray-900">
          ${discountInfo.discountedPrice.toFixed(2)}
        </span>
        {hasDiscount && (
          <span className="text-sm text-gray-500 line-through">
            ${discountInfo.originalPrice.toFixed(2)}
          </span>
        )}
      </div>
    );
  }

  if (variant === 'cart') {
    return (
      <div className="flex flex-col gap-1 text-sm">
        <div className="text-gray-600">
          ${discountInfo.originalPrice.toFixed(2)} × qty
        </div>
        {hasDiscount && (
          <>
            <div className="text-green-700 font-medium">
              − ${discountInfo.discountAmount.toFixed(2)} ({discountInfo.discountPercentage}%)
            </div>
            <div className="text-gray-900 font-semibold">
              ${discountInfo.discountedPrice.toFixed(2)}
            </div>
          </>
        )}
        {discountInfo.exclusionReason && (
          <div className="text-xs text-gray-600">
            {discountInfo.exclusionReason}
          </div>
        )}
      </div>
    );
  }

  return null;
}
