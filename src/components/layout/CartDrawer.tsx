import { useState, useEffect, useRef } from 'react';
import { X, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../cart/CartContext';
import { fetchCartInventory } from '../../services/catalog';
import { useBusinessDiscounts } from '../../hooks/useBusinessDiscounts';
import { calculateDiscountedPrice, getProductCategory } from '../../lib/discounts';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

export default function CartDrawer({ open, onClose }: CartDrawerProps) {
  const navigate = useNavigate();
  const { items, subtotal, updateQuantity, removeItem, setFulfillmentType } = useCart();
  const { businessAccount } = useBusinessDiscounts();
  const [stockLimits, setStockLimits] = useState<Map<string, number>>(new Map());
  const [stockWarnings, setStockWarnings] = useState<Map<string, string>>(new Map());

  const prevOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = open && !prevOpenRef.current;
    prevOpenRef.current = open;

    if (justOpened) {
      setFulfillmentType('PICKUP');
      if (items.length > 0) {
        const itemIds = items.map((i) => i.itemId);
        fetchCartInventory(itemIds)
          .then((limits) => {
            setStockLimits(limits);
            const warnings = new Map<string, string>();
            for (const item of items) {
              const max = limits.get(item.variationId);
              if (max !== undefined && item.quantity > max) {
                const clamped = Math.max(max, 0);
                if (clamped <= 0) {
                  removeItem(item.variationId);
                } else {
                  updateQuantity(item.variationId, clamped);
                }
                warnings.set(item.variationId, `Only ${max} in stock`);
              }
            }
            setStockWarnings(warnings);
          })
          .catch(() => {});
      }
    }
  }, [open, setFulfillmentType, items, removeItem, updateQuantity]);

  const handleClose = () => {
    setStockWarnings(new Map());
    onClose();
  };

  const handleCheckout = () => {
    if (items.length === 0) return;
    handleClose();
    navigate('/checkout');
  };

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm" onClick={handleClose} />
      )}
      <div
        className={`fixed top-0 right-0 z-[61] h-full w-full max-w-md bg-white shadow-2xl transform transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-brand-navy" />
              <h2 className="text-lg font-semibold text-brand-navy">Your Cart</h2>
            </div>
            <button
              onClick={handleClose}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-gray-400 hover:text-brand-navy active:text-brand-navy transition-colors -mr-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
              <ShoppingBag className="w-12 h-12 text-gray-300 mb-4" />
              <p className="text-lg font-semibold text-brand-navy mb-1">Your cart is empty</p>
              <p className="text-sm text-gray-500">Add items from the shop to get started.</p>
            </div>
          ) : (
            <>
              <CartItems
                items={items}
                updateQuantity={updateQuantity}
                removeItem={removeItem}
                stockLimits={stockLimits}
                stockWarnings={stockWarnings}
                setStockWarnings={setStockWarnings}
              />

              <div className="border-t border-gray-200 px-6 py-4 space-y-4">
                <CartPricingSummary items={items} subtotal={subtotal} businessAccount={businessAccount} />

                <button
                  className="btn-primary w-full"
                  onClick={handleCheckout}
                >
                  Checkout
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

function CartPricingSummary({
  items,
  subtotal,
  businessAccount,
}: {
  items: ReturnType<typeof useCart>['items'];
  subtotal: number;
  businessAccount: any;
}) {
  let totalDiscount = 0;

  items.forEach((item) => {
    const category = getProductCategory(item.itemId, item);
    const discountInfo = calculateDiscountedPrice(
      item.unitPrice,
      category,
      businessAccount
    );
    totalDiscount += (item.unitPrice - discountInfo.discountedPrice) * item.quantity;
  });

  const finalTotal = Math.max(0, subtotal - totalDiscount);
  const showDiscount = businessAccount && totalDiscount > 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-600">Subtotal</span>
        <span className="text-sm text-gray-900">${subtotal.toFixed(2)}</span>
      </div>
      {showDiscount && (
        <>
          <div className="flex items-center justify-between">
            <span className="text-sm text-green-700 font-medium">Business Discount</span>
            <span className="text-sm text-green-700 font-medium">
              − ${totalDiscount.toFixed(2)}
            </span>
          </div>
          <div className="border-t border-gray-200 pt-2 flex items-center justify-between">
            <span className="text-base font-semibold text-gray-900">Total</span>
            <span className="text-lg font-bold text-brand-navy">${finalTotal.toFixed(2)}</span>
          </div>
          <p className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            Business pricing applied based on your approved account
          </p>
        </>
      )}
      {!showDiscount && (
        <div className="flex items-center justify-between border-t border-gray-200 pt-2">
          <span className="text-base font-semibold text-gray-900">Total</span>
          <span className="text-lg font-bold text-brand-navy">${subtotal.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
}

function CartItems({
  items,
  updateQuantity,
  removeItem,
  stockLimits,
  stockWarnings,
  setStockWarnings,
}: {
  items: ReturnType<typeof useCart>['items'];
  updateQuantity: (id: string, qty: number) => void;
  removeItem: (id: string) => void;
  stockLimits: Map<string, number>;
  stockWarnings: Map<string, string>;
  setStockWarnings: (w: Map<string, string>) => void;
}) {
  const handleIncrement = (variationId: string, currentQty: number) => {
    const max = stockLimits.get(variationId);
    if (max !== undefined && currentQty >= max) {
      const next = new Map(stockWarnings);
      next.set(variationId, `Only ${max} in stock`);
      setStockWarnings(next);
      return;
    }
    updateQuantity(variationId, currentQty + 1);
  };

  return (
    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
      {items.map((item) => {
        const max = stockLimits.get(item.variationId);
        const atMax = max !== undefined && item.quantity >= max;
        const warning = stockWarnings.get(item.variationId);

        return (
          <div key={item.variationId} className="flex gap-4">
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-20 h-20 object-cover rounded-lg flex-shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-brand-navy truncate">{item.name}</p>
              <p className="text-xs text-gray-500 mt-0.5">{item.variantName}</p>
              <p className="text-sm font-semibold text-brand-navy mt-1">
                ${item.unitPrice.toFixed(2)}
              </p>
              <div className="flex items-center gap-1 mt-2">
                <button
                  onClick={() => updateQuantity(item.variationId, item.quantity - 1)}
                  className="min-w-[44px] min-h-[44px] rounded-md border border-gray-300 flex items-center justify-center text-gray-500 hover:border-brand-navy hover:text-brand-navy active:bg-gray-50 transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-sm font-medium w-8 text-center">{item.quantity}</span>
                <button
                  onClick={() => handleIncrement(item.variationId, item.quantity)}
                  disabled={atMax}
                  className={`min-w-[44px] min-h-[44px] rounded-md border flex items-center justify-center transition-colors ${
                    atMax
                      ? 'border-gray-200 text-gray-300 cursor-not-allowed'
                      : 'border-gray-300 text-gray-500 hover:border-brand-navy hover:text-brand-navy active:bg-gray-50'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => removeItem(item.variationId)}
                  className="ml-auto min-w-[44px] min-h-[44px] rounded-md flex items-center justify-center text-gray-400 hover:text-red-500 active:text-red-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              {warning && (
                <p className="text-xs text-amber-600 mt-1">{warning}</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
