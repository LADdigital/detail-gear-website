import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, Phone, Mail } from 'lucide-react';
import { useCart } from '../cart/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useBusinessDiscounts } from '../hooks/useBusinessDiscounts';
import { supabase } from '../lib/supabase';
import { createOrder, updateCustomerStats } from '../services/orderTracking';
import { calculateCheckoutTotals } from '../services/checkoutHelper';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

interface LineItem {
  name: string;
  quantity: number;
  priceCents: number;
}

interface PickupOrder {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  notes: string;
  status: string;
  created_at: string;
  line_items: LineItem[];
  total_amount: number;
}

export default function OrderCompletePage() {
  const { clearCart, items } = useCart();
  const { user } = useAuth();
  const { businessAccount } = useBusinessDiscounts();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState<PickupOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [processingOrder, setProcessingOrder] = useState(false);

  useEffect(() => {
    const processOrder = async () => {
      const orderId = searchParams.get('order_id');

      if (user && items.length > 0 && !processingOrder) {
        setProcessingOrder(true);

        try {
          const { subtotal, discountTotal, total } = calculateCheckoutTotals(
            items,
            businessAccount
          );

          if (user?.id) {
            await createOrder({
              userId: user.id,
              businessAccountId: businessAccount?.id,
              customerName: '',
              customerEmail: user.email || '',
              customerPhone: '',
              lineItems: items,
              subtotal,
              discountTotal,
              totalAmount: total,
            });

            await updateCustomerStats(user.id, businessAccount?.id || null, total);
          }

          const lineItems = items.map(item => ({
            name: item.name,
            quantity: item.quantity,
            price: item.unitPrice / 100,
          }));

          const { data: { session } } = await supabase.auth.getSession();

          if (session) {
            const response = await fetch(`${SUPABASE_URL}/functions/v1/process-order`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${session.access_token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                orderTotal: total,
                orderId: orderId || 'unknown',
                lineItems,
              }),
            });

            if (response.ok) {
              const result = await response.json();
              console.log('Order processed successfully:', result);
            }
          }
        } catch (err) {
          console.error('Failed to process order:', err);
        }
      }

      clearCart();

      if (orderId) {
        supabase
          .from('pickup_orders')
          .select('*')
          .eq('id', orderId)
          .maybeSingle()
          .then(({ data }) => {
            setOrder(data);
            setLoading(false);
          })
          .catch(() => {
            setLoading(false);
          });
      } else {
        setLoading(false);
      }
    };

    processOrder();
  }, [searchParams]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 md:py-20">
      <div className="text-center mb-12">
        <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-8 h-8 text-emerald-600" />
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-brand-navy mb-3">
          Your application has been received
        </h1>
        <p className="text-gray-600 leading-relaxed">
          We'll notify you when your order is ready for pickup.
        </p>
      </div>

      {!loading && order && (
        <>
          <div className="bg-gray-50 rounded-lg border border-gray-200 p-6 md:p-8 mb-8 space-y-6">
            <div className="grid sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Order ID
              </p>
              <p className="text-sm font-mono text-brand-navy break-all">
                {order.id}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Status
              </p>
              <p className="text-sm font-medium text-emerald-600 capitalize">
                {order.status === 'confirmed' ? 'Payment Confirmed' : 'Payment Pending'}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Name
              </p>
              <p className="text-sm text-gray-900 font-medium">
                {order.customer_name}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Phone
              </p>
              <a
                href={`tel:${order.customer_phone}`}
                className="text-sm text-brand-red hover:text-brand-red-light transition-colors inline-flex items-center gap-1"
              >
                <Phone className="w-4 h-4" />
                {order.customer_phone}
              </a>
            </div>

            <div className="sm:col-span-2">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Email
              </p>
              <a
                href={`mailto:${order.customer_email}`}
                className="text-sm text-brand-red hover:text-brand-red-light transition-colors inline-flex items-center gap-1"
              >
                <Mail className="w-4 h-4" />
                {order.customer_email}
              </a>
            </div>
          </div>

          {order.notes && (
            <div className="border-t border-gray-200 pt-6">
              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-xs font-semibold text-blue-900 uppercase tracking-wide mb-1">
                  Notes
                </p>
                <p className="text-sm text-blue-900">
                  {order.notes}
                </p>
              </div>
            </div>
          )}
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6 md:p-8 mb-8">
            <h2 className="text-lg font-bold text-brand-navy mb-6">Order Items</h2>
            <div className="space-y-4">
              {order.line_items && order.line_items.length > 0 ? (
                <>
                  {order.line_items.map((item: LineItem, index: number) => (
                    <div key={index} className="flex items-center justify-between py-3 border-b border-gray-200 last:border-b-0">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{item.name}</p>
                        <p className="text-xs text-gray-500 mt-1">Qty: {item.quantity}</p>
                      </div>
                      <p className="text-sm font-semibold text-brand-navy">
                        ${((item.priceCents * item.quantity) / 100).toFixed(2)}
                      </p>
                    </div>
                  ))}
                  <div className="pt-4 flex items-center justify-between border-t-2 border-gray-900">
                    <p className="font-bold text-gray-900">Total</p>
                    <p className="text-lg font-bold text-brand-navy">
                      ${(order.total_amount / 100).toFixed(2)}
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">No items in this order</p>
              )}
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
            <h3 className="font-semibold text-blue-900 mb-3">Pickup Location</h3>
            <p className="text-sm text-blue-900">Detail Gear</p>
            <p className="text-sm text-blue-900">1001 University Pkwy Unit A</p>
            <p className="text-sm text-blue-900">Yakima, WA 98901</p>
          </div>
        </>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link to="/shop" className="btn-primary">
          Back to Shop
        </Link>
        <Link to="/" className="btn-secondary">
          Back to Home
        </Link>
      </div>
    </div>
  );
}
