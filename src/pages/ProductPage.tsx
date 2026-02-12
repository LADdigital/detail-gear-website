import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShoppingCart, ArrowLeft, AlertCircle, Package, Check } from 'lucide-react';
import ProductGallery from '../components/ui/ProductGallery';
import VariantSelector from '../components/ui/VariantSelector';
import QuantitySelector from '../components/ui/QuantitySelector';
import { PricingDisplay } from '../components/ui/PricingDisplay';
import { useProductDetail } from '../services/useProductDetail';
import { useCart } from '../cart/CartContext';
import { useBusinessDiscounts } from '../hooks/useBusinessDiscounts';
import { calculateDiscountedPrice, getProductCategory } from '../lib/discounts';
import type { ItemVariation, InventoryStatus } from '../services/catalog';

const PLACEHOLDER_IMAGE = '/detail_gear_png_08:05.png';

function InventoryBadge({ status }: { status: InventoryStatus }) {
  if (status === 'IN_STOCK')
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        In Stock
      </span>
    );
  if (status === 'LOW')
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        Low Stock
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 bg-red-50 px-2.5 py-1 rounded-full">
      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
      Out of Stock
    </span>
  );
}

function ProductSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div className="skeleton h-4 w-32 mb-6 rounded" />
      <div className="grid md:grid-cols-2 gap-8 md:gap-12">
        <div className="aspect-square skeleton rounded-xl" />
        <div className="space-y-6">
          <div>
            <div className="skeleton h-3 w-20 mb-2" />
            <div className="skeleton h-8 w-3/4 mb-3" />
            <div className="skeleton h-7 w-24" />
          </div>
          <div className="space-y-2">
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-2/3" />
          </div>
          <div className="border-t border-gray-200 pt-6 space-y-5">
            <div className="flex gap-2">
              <div className="skeleton h-10 w-20 rounded-lg" />
              <div className="skeleton h-10 w-20 rounded-lg" />
              <div className="skeleton h-10 w-20 rounded-lg" />
            </div>
            <div className="skeleton h-10 w-32 rounded-lg" />
          </div>
          <div className="skeleton h-12 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const { item, loading, error } = useProductDetail(id);
  const { items: cartItems, addItem } = useCart();
  const { businessAccount } = useBusinessDiscounts();
  const [selectedVariation, setSelectedVariation] = useState<ItemVariation | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [addedFlash, setAddedFlash] = useState(false);
  const [stockWarning, setStockWarning] = useState<string | null>(null);
  const [discountInfo, setDiscountInfo] = useState<any>(null);

  const activeVariation = item ? (selectedVariation || item.variations[0]) : null;
  const inventoryCount = activeVariation?.inventoryCount;
  const inventoryStatus = activeVariation?.inventoryStatus ?? 'IN_STOCK';
  const isOutOfStock = inventoryStatus === 'OUT';

  useEffect(() => {
    if (!activeVariation) return;
    setStockWarning(null);
    const max = activeVariation.inventoryCount;
    if (max !== undefined && quantity > max) {
      setQuantity(Math.max(1, max));
    }
  }, [activeVariation?.variationId]);

  useEffect(() => {
    if (!item || !activeVariation) {
      setDiscountInfo(null);
      return;
    }
    const category = getProductCategory(item.id, item);
    const newDiscountInfo = calculateDiscountedPrice(
      activeVariation.price.amount,
      category,
      businessAccount,
      undefined
    );
    setDiscountInfo(newDiscountInfo);
  }, [item?.id, activeVariation?.price.amount, businessAccount]);

  if (loading) return <ProductSkeleton />;

  if (error || !item) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8 text-brand-red" />
        </div>
        <h1 className="text-2xl font-bold text-brand-navy mb-2">
          {error === 'Item not found' ? 'Product Not Found' : 'Something Went Wrong'}
        </h1>
        <p className="text-gray-500 mt-2 mb-6">
          {error === 'Item not found'
            ? "This product doesn't exist or has been removed."
            : error || 'Unable to load product details.'}
        </p>
        <Link to="/shop" className="btn-primary">
          Back to Shop
        </Link>
      </div>
    );
  }

  const price = activeVariation?.price.amount ?? 0;
  const categorySlug = (item.categories[0] || '').toLowerCase();
  const categoryLabel = item.categories[0] || 'Products';
  const galleryImages = item.images.length > 0 ? item.images : [PLACEHOLDER_IMAGE];

  const handleAddToCart = () => {
    if (!activeVariation || isOutOfStock) return;

    const existingInCart = cartItems.find(
      (i) => i.variationId === activeVariation.variationId
    );
    const currentQtyInCart = existingInCart?.quantity || 0;

    if (inventoryCount !== undefined) {
      const wouldBeTotal = currentQtyInCart + quantity;
      if (wouldBeTotal > inventoryCount) {
        const allowed = Math.max(0, inventoryCount - currentQtyInCart);
        if (allowed <= 0) {
          setStockWarning(`Only ${inventoryCount} in stock`);
          return;
        }
        setStockWarning(`Only ${inventoryCount} in stock`);
        addItem({
          itemId: item.id,
          variationId: activeVariation.variationId,
          name: item.name,
          variantName: activeVariation.variationName,
          unitPrice: activeVariation.price.amount,
          imageUrl: galleryImages[0],
          quantity: allowed,
        });
        setAddedFlash(true);
        setTimeout(() => setAddedFlash(false), 1500);
        return;
      }
    }

    setStockWarning(null);
    addItem({
      itemId: item.id,
      variationId: activeVariation.variationId,
      name: item.name,
      variantName: activeVariation.variationName,
      unitPrice: activeVariation.price.amount,
      imageUrl: galleryImages[0],
      quantity,
    });
    setAddedFlash(true);
    setTimeout(() => setAddedFlash(false), 1500);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <Link
        to={categorySlug ? `/shop/${categorySlug}` : '/shop'}
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-brand-navy transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to {categoryLabel}
      </Link>

      <div className="grid md:grid-cols-2 gap-8 md:gap-12">
        <ProductGallery images={galleryImages} name={item.name} />

        <div className="space-y-6">
          <div>
            {categoryLabel && (
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-1">
                {categoryLabel}
              </p>
            )}
            <h1 className="text-2xl md:text-3xl font-bold text-brand-navy">{item.name}</h1>
            <div className="flex items-center gap-3 mt-3">
              {discountInfo ? (
                <div className="flex-1">
                  <PricingDisplay discountInfo={discountInfo} variant="detail" />
                </div>
              ) : (
                <p className="text-2xl font-bold text-brand-red">${price.toFixed(2)}</p>
              )}
              <InventoryBadge status={inventoryStatus} />
            </div>
          </div>

          {item.description && (
            <p className="text-gray-600 leading-relaxed">{item.description}</p>
          )}

          <div className="border-t border-gray-200 pt-6 space-y-5">
            {item.variations.length > 1 && (
              <VariantSelector
                variations={item.variations}
                onSelect={(v) => {
                  setSelectedVariation(v);
                  setAddedFlash(false);
                  setStockWarning(null);
                }}
              />
            )}
            {!isOutOfStock && (
              <QuantitySelector
                value={quantity}
                onChange={setQuantity}
                max={inventoryCount}
              />
            )}
          </div>

          {stockWarning && (
            <p className="text-sm text-amber-600 font-medium">{stockWarning}</p>
          )}

          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className={`w-full text-base flex items-center justify-center px-6 py-3 min-h-[44px] font-semibold rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 cursor-pointer ${
              addedFlash
                ? 'bg-emerald-600 text-white focus:ring-emerald-500'
                : isOutOfStock
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed focus:ring-gray-300'
                  : 'bg-brand-red text-white hover:bg-brand-red-dark focus:ring-brand-red'
            }`}
          >
            {addedFlash ? (
              <>
                <Check className="w-5 h-5 mr-2" />
                Added to Cart
              </>
            ) : isOutOfStock ? (
              <>
                <Package className="w-5 h-5 mr-2" />
                Out of Stock
              </>
            ) : (
              <>
                <ShoppingCart className="w-5 h-5 mr-2" />
                Add to Cart
              </>
            )}
          </button>

        </div>
      </div>
    </div>
  );
}
