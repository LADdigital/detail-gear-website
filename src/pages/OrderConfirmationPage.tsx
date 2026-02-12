import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle, Loader2, AlertCircle } from 'lucide-react';
import { useCart } from '../cart/CartContext';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

interface OrderDetails {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  pickupTime: string;
  notes: string;
  items: Array<{
    name: string;
    quantity: number;
    priceCents: number;
  }>;
  totalCents: number;
}

export default function OrderConfirmationPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clearCart } = useCart();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);

  useEffect(() => {
    const orderId = searchParams.get('order_id');

    if (!orderId) {
      setError('No order found. Redirecting to shop.');
      setTimeout(() => navigate('/shop'), 2000);
      return;
    }

    const processOrderCompletion = async () => {
      try {
        const response = await fetch(`${SUPABASE_URL}/functions/v1/process-order`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ orderId }),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          setError(data.error || 'Unable to process order confirmation.');
          setLoading(false);
          return;
        }

        setOrderDetails(data.orderDetails || null);
        clearCart();
        setLoading(false);
      } catch (err) {
        setError('Unable to process order confirmation. Please check your email for details.');
        setLoading(false);
      }
    };

    processOrderCompletion();
  }, [searchParams, navigate, clearCart]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <Loader2 className="w-12 h-12 animate-spin text-brand-red mx-auto mb-4" />
        <p className="text-gray-600">Processing your order...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
          <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Order Processing Error</h2>
          <p className="text-gray-700 mb-6">{error}</p>
          <Link to="/shop" className="btn-primary">
            Return to Shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="text-center mb-12">
        <div className="flex justify-center mb-6">
          <CheckCircle className="w-16 h-16 text-green-600" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
          Payment Successful
        </h1>
        <p className="text-lg text-gray-600 mb-6">
          Thank you for your order. We've received your payment and are preparing your items.
        </p>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-8 mb-8">
        <h2 className="text-lg font-semibold text-blue-900 mb-4">What Happens Next</h2>
        <div className="space-y-3 text-blue-800">
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold">
              1
            </div>
            <p>Orders are typically ready within <span className="font-semibold">30 minutes to 1 hour</span></p>
          </div>
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold">
              2
            </div>
            <p>You'll receive an <span className="font-semibold">email confirmation</span> shortly</p>
          </div>
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold">
              3
            </div>
            <p>We'll send you another <span className="font-semibold">notification when ready</span> for pickup</p>
          </div>
        </div>
      </div>

      {orderDetails && (
        <div className="bg-white rounded-xl border border-gray-200 p-8 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Order Details</h2>

          <div className="space-y-4 pb-6 border-b border-gray-200 mb-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Name</p>
                <p className="font-medium text-gray-900">{orderDetails.customerName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Email</p>
                <p className="font-medium text-gray-900 break-all">{orderDetails.customerEmail}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Phone</p>
                <p className="font-medium text-gray-900">{orderDetails.customerPhone}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Pickup Time</p>
                <p className="font-medium text-gray-900">{orderDetails.pickupTime}</p>
              </div>
            </div>
            {orderDetails.notes && (
              <div>
                <p className="text-sm text-gray-600">Notes</p>
                <p className="text-gray-900">{orderDetails.notes}</p>
              </div>
            )}
          </div>

          <div className="space-y-3 pb-6 border-b border-gray-200 mb-6">
            <p className="font-semibold text-gray-900">Items</p>
            {orderDetails.items.map((item, idx) => (
              <div key={idx} className="flex justify-between text-sm">
                <span className="text-gray-600">
                  {item.name} × {item.quantity}
                </span>
                <span className="font-medium text-gray-900">
                  ${(item.priceCents / 100).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center">
            <span className="text-lg font-semibold text-gray-900">Total</span>
            <span className="text-2xl font-bold text-brand-navy">
              ${(orderDetails.totalCents / 100).toFixed(2)}
            </span>
          </div>
        </div>
      )}

      <div className="text-center">
        <Link to="/shop" className="btn-primary mb-3">
          Continue Shopping
        </Link>
        <p className="text-sm text-gray-600">
          Questions? <a href="mailto:contact@detailgear.com" className="text-brand-red hover:text-brand-red-dark font-medium">
            Contact us
          </a>
        </p>
      </div>
    </div>
  );
}
