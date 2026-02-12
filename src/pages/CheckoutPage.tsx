import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, AlertCircle, Loader2, ExternalLink, RefreshCw } from 'lucide-react';
import { useCart } from '../cart/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useBusinessDiscounts } from '../hooks/useBusinessDiscounts';
import { useCheckoutInventory } from '../hooks/useCheckoutInventory';
import { calculateDiscountedPrice, getProductCategory } from '../lib/discounts';
import { supabase } from '../lib/supabase';
import PaymentDiagnostics from '../components/ui/PaymentDiagnostics';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

const INPUT_CLASS =
  'w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red transition-colors';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, subtotal, updateQuantity, removeItem } = useCart();
  const { user } = useAuth();
  const { businessAccount } = useBusinessDiscounts();
  const {
    loading: inventoryLoading,
    getAvailable,
    isOutOfStock,
    exceedsStock,
    hasAnyStockIssue,
    refresh: refreshInventory,
  } = useCheckoutInventory(items);

  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [customerInfo, setCustomerInfo] = useState({
    fullName: '',
    email: '',
    phone: '',
  });

  useEffect(() => {
    if (!user) return;

    (async () => {
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('first_name, last_name, email, phone_number')
        .eq('id', user.id)
        .maybeSingle();

      if (profile) {
        const name = `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
        setCustomerInfo({
          fullName: name,
          email: profile.email || user.email || '',
          phone: profile.phone_number || '',
        });
      } else {
        setCustomerInfo((prev) => ({ ...prev, email: user.email || '' }));
      }
    })();
  }, [user]);

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <p className="text-lg text-gray-600 mb-4">Your cart is empty</p>
          <button onClick={() => navigate('/shop')} className="btn-primary">
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  let totalDiscount = 0;
  items.forEach((item) => {
    const category = getProductCategory(item.itemId, item);
    const discountInfo = calculateDiscountedPrice(item.unitPrice, category, businessAccount);
    totalDiscount += (item.unitPrice - discountInfo.discountedPrice) * item.quantity;
  });

  const discountedSubtotal = Math.max(0, subtotal - totalDiscount);
  const finalTotal = discountedSubtotal;
  const stockIssueExists = !inventoryLoading && hasAnyStockIssue(items);

  const handleQuantityChange = (variationId: string, newQty: number) => {
    const available = getAvailable(variationId);
    if (available !== null && newQty > available) return;
    if (newQty < 1) return;
    updateQuantity(variationId, newQty);
  };

  const handleCustomerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setCustomerInfo((prev) => ({ ...prev, [name]: value }));
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerInfo.fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!customerInfo.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerInfo.email)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (hasAnyStockIssue(items)) {
      setError('One or more items exceed available stock. Please update your cart.');
      return;
    }

    setError(null);
    setProcessing(true);

    try {
      await refreshInventory();
      if (hasAnyStockIssue(items)) {
        setError('Stock has changed since you loaded the page. Please review your cart.');
        setProcessing(false);
        return;
      }

      const authToken = user
        ? (await supabase.auth.getSession()).data.session?.access_token
        : null;

      const response = await fetch(`${SUPABASE_URL}/functions/v1/create-square-payment-link`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken || SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: items.map((item) => {
            const category = getProductCategory(item.itemId, item);
            const discountInfo = calculateDiscountedPrice(item.unitPrice, category, businessAccount);
            return {
              variationId: item.variationId,
              name: item.variantName ? `${item.name} - ${item.variantName}` : item.name,
              quantity: item.quantity,
              priceCents: Math.round(discountInfo.discountedPrice * 100),
            };
          }),
          customer: {
            fullName: customerInfo.fullName.trim(),
            email: customerInfo.email.trim(),
            phone: customerInfo.phone.trim() || null,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMsg = data.error || 'Failed to create checkout';
        const detail = data.detail ? ` - ${data.detail}` : '';
        setError(`${errorMsg}${detail}`);
        return;
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        setError('Failed to create checkout link. Please try again.');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(`Connection error: ${message}`);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            {error && (
              <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg mb-6">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <form onSubmit={handleCheckout} className="space-y-6">
              <div>
                <h3 className="text-base font-semibold text-brand-navy mb-4">Contact Information</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-brand-navy mb-1.5">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="fullName"
                      value={customerInfo.fullName}
                      onChange={handleCustomerChange}
                      className={INPUT_CLASS}
                      placeholder="First Last"
                      required
                      disabled={processing}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-brand-navy mb-1.5">
                        Email <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={customerInfo.email}
                        onChange={handleCustomerChange}
                        className={INPUT_CLASS}
                        placeholder="you@example.com"
                        required
                        disabled={processing}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-navy mb-1.5">
                        Phone
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={customerInfo.phone}
                        onChange={handleCustomerChange}
                        className={INPUT_CLASS}
                        placeholder="(509) 555-0123"
                        disabled={processing}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={processing || stockIssueExists || inventoryLoading}
                  className="btn-primary w-full flex items-center justify-center gap-2"
                >
                  {processing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating Checkout...
                    </>
                  ) : inventoryLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Checking stock...
                    </>
                  ) : stockIssueExists ? (
                    'Update cart to continue'
                  ) : (
                    <>
                      Pay ${finalTotal.toFixed(2)}
                      <ExternalLink className="w-4 h-4" />
                    </>
                  )}
                </button>
                {!stockIssueExists && !inventoryLoading && (
                  <p className="text-xs text-gray-500 text-center mt-2">
                    You'll be redirected to Square's secure checkout to complete payment
                  </p>
                )}
                {import.meta.env.DEV && <PaymentDiagnostics />}
              </div>
            </form>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-gray-200 p-6 sticky top-24">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Order Summary</h3>
              {!inventoryLoading && (
                <button
                  type="button"
                  onClick={refreshInventory}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600 active:text-gray-800 transition-colors -mr-2"
                  title="Refresh stock"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              )}
            </div>

            {stockIssueExists && (
              <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg mb-4">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700">
                  One or more items exceed available stock. Please update your cart.
                </p>
              </div>
            )}

            <div className="space-y-3 mb-6 max-h-96 overflow-y-auto">
              {items.map((item) => {
                const category = getProductCategory(item.itemId, item);
                const discountInfo = calculateDiscountedPrice(
                  item.unitPrice,
                  category,
                  businessAccount
                );
                const lineTotal = discountInfo.discountedPrice * item.quantity;
                const available = getAvailable(item.variationId);
                const outOfStock = isOutOfStock(item.variationId);
                const overStock = exceedsStock(item.variationId, item.quantity);
                const atMax = available !== null && item.quantity >= available;
                const atMin = item.quantity <= 1;

                return (
                  <div
                    key={item.variationId}
                    className={`flex gap-3 pb-3 border-b border-gray-200 last:border-0 ${
                      outOfStock ? 'opacity-60' : ''
                    }`}
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-16 h-16 object-cover rounded-lg flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                      <p className="text-xs text-gray-500">{item.variantName}</p>

                      {outOfStock ? (
                        <p className="text-xs font-semibold text-red-600 mt-1">Out of stock</p>
                      ) : (
                        <p className="text-sm font-semibold text-brand-navy mt-1">
                          ${lineTotal.toFixed(2)}
                        </p>
                      )}

                      {!outOfStock && overStock && available !== null && (
                        <p className="text-xs text-amber-600 font-medium mt-0.5">
                          Only {available} left in stock
                        </p>
                      )}

                      {!outOfStock && !overStock && available !== null && available <= 5 && available > 0 && (
                        <p className="text-xs text-amber-600 mt-0.5">
                          Only {available} left in stock
                        </p>
                      )}

                      <div className="flex items-center gap-1 mt-2">
                        {outOfStock ? (
                          <button
                            type="button"
                            onClick={() => removeItem(item.variationId)}
                            disabled={processing}
                            className="min-h-[44px] px-3 text-xs text-red-600 hover:text-red-700 active:text-red-800 font-medium disabled:opacity-50"
                          >
                            Remove
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(item.variationId, item.quantity - 1)}
                              disabled={processing || atMin}
                              className="min-w-[44px] min-h-[44px] rounded-md border border-gray-300 flex items-center justify-center text-gray-500 hover:border-brand-navy hover:text-brand-navy active:bg-gray-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className={`text-xs font-medium w-6 text-center ${overStock ? 'text-red-600' : ''}`}>
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(item.variationId, item.quantity + 1)}
                              disabled={processing || atMax}
                              className="min-w-[44px] min-h-[44px] rounded-md border border-gray-300 flex items-center justify-center text-gray-500 hover:border-brand-navy hover:text-brand-navy active:bg-gray-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeItem(item.variationId)}
                              disabled={processing}
                              className="ml-auto min-w-[44px] min-h-[44px] rounded-md flex items-center justify-center text-gray-400 hover:text-red-500 active:text-red-600 transition-colors disabled:opacity-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-gray-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Subtotal</span>
                <span className="text-sm font-medium text-gray-900">${subtotal.toFixed(2)}</span>
              </div>

              {businessAccount && totalDiscount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-green-700">Business Discount</span>
                  <span className="text-sm font-medium text-green-700">-${totalDiscount.toFixed(2)}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                <span className="text-base font-semibold text-gray-900">Total</span>
                <span className="text-xl font-bold text-brand-navy">${finalTotal.toFixed(2)}</span>
              </div>

              {businessAccount && totalDiscount > 0 && (
                <p className="text-xs text-blue-600 bg-blue-50 px-3 py-2 rounded-lg mt-3">
                  Business pricing applied
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
