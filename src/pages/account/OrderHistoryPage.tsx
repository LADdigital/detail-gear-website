import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getUserOrders } from '../../services/orderTracking';
import type { Order } from '../../services/orderTracking';

export default function OrderHistoryPage() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;

    if (!user?.id) {
      setError('Please log in to view orders');
      setLoading(false);
      return;
    }

    fetchOrders();
  }, [user?.id, authLoading]);

  async function fetchOrders() {
    try {
      setError(null);
      const data = await getUserOrders(user!.id);
      setOrders(data);
    } catch (err) {
      console.error('Error loading orders:', err);
      setError('Failed to load order history');
    } finally {
      setLoading(false);
    }
  }

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-50 text-amber-700 border border-amber-200',
    paid: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    fulfilled: 'bg-blue-50 text-blue-700 border border-blue-200',
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <Link
        to="/account"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-brand-navy transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Account
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-brand-navy mb-2">Order History</h1>
        <p className="text-gray-600">View all your orders and track pickups</p>
      </div>

      {authLoading || loading ? (
        <div className="text-center py-12">
          <div className="inline-block">
            <div className="w-8 h-8 border-4 border-gray-200 border-t-brand-red rounded-full animate-spin" />
          </div>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          {error}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-12">
          <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 mb-6">No orders yet</p>
          <Link to="/shop" className="btn-primary">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white border border-gray-200 rounded-lg p-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Order ID</p>
                  <p className="text-sm font-mono text-gray-900 break-all">{order.id.substring(0, 8)}...</p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Date</p>
                  <p className="text-sm text-gray-900">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Total</p>
                  <p className="text-sm font-semibold text-gray-900">
                    ${order.totalAmount.toFixed(2)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Status</p>
                  <span className={`inline-block px-2 py-1 text-xs font-medium rounded ${statusColors[order.status] || statusColors.pending}`}>
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </span>
                </div>
              </div>

              {order.discountTotal > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-xs text-green-700 bg-green-50 px-2 py-1 rounded inline-block">
                    Business Discount: ${order.discountTotal.toFixed(2)}
                  </p>
                </div>
              )}

              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Items</p>
                <ul className="text-sm text-gray-600 space-y-1">
                  {order.lineItems.slice(0, 2).map((item, idx) => (
                    <li key={idx}>
                      {item.name} × {item.quantity}
                    </li>
                  ))}
                  {order.lineItems.length > 2 && (
                    <li className="text-gray-500">
                      +{order.lineItems.length - 2} more items
                    </li>
                  )}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
