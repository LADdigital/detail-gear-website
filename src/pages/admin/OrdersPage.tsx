import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getAllOrders, updateOrderStatus } from '../../services/orderTracking';
import type { Order } from '../../services/orderTracking';

export default function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  useEffect(() => {
    if (user?.role !== 'admin') {
      setError('Access denied');
      setLoading(false);
      return;
    }

    fetchOrders();
  }, [user?.role]);

  async function fetchOrders() {
    try {
      setError(null);
      const data = await getAllOrders(200);
      setOrders(data);
    } catch (err) {
      console.error('Error loading orders:', err);
      setError('Failed to load orders');
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(orderId: string, newStatus: string) {
    try {
      const success = await updateOrderStatus(
        orderId,
        newStatus as 'pending' | 'paid' | 'fulfilled'
      );

      if (success) {
        setOrders(
          orders.map((o) => (o.id === orderId ? { ...o, status: newStatus as any } : o))
        );
      }
    } catch (err) {
      console.error('Error updating order:', err);
    }
  }

  const filteredOrders = orders.filter(
    (o) => selectedStatus === 'all' || o.status === selectedStatus
  );

  const totalRevenue = filteredOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const businessOrders = filteredOrders.filter((o) => o.businessAccountId).length;
  const totalDiscount = filteredOrders.reduce((sum, o) => sum + o.discountTotal, 0);

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-50 text-amber-700 border border-amber-200',
    paid: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    fulfilled: 'bg-blue-50 text-blue-700 border border-blue-200',
  };

  if (user?.role !== 'admin') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
          <div>
            <h3 className="font-semibold text-red-900">Access Denied</h3>
            <p className="text-sm text-red-800">You don't have permission to view this page</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-brand-navy mb-2">Orders Management</h1>
        <p className="text-gray-600">View and manage all orders</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Total Orders</p>
          <p className="text-2xl font-bold text-brand-navy">{filteredOrders.length}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Total Revenue</p>
          <p className="text-2xl font-bold text-brand-navy">${totalRevenue.toFixed(2)}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Business Orders</p>
          <p className="text-2xl font-bold text-brand-navy">{businessOrders}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Total Discounts</p>
          <p className="text-2xl font-bold text-green-600">${totalDiscount.toFixed(2)}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
        <div className="flex flex-wrap gap-2">
          {['all', 'pending', 'paid', 'fulfilled'].map((status) => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                selectedStatus === status
                  ? 'bg-brand-red text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {status === 'all' ? 'All Orders' : status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block">
            <div className="w-8 h-8 border-4 border-gray-200 border-t-brand-red rounded-full animate-spin" />
          </div>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">{error}</div>
      ) : filteredOrders.length === 0 ? (
        <div className="text-center py-12 text-gray-500">No orders found</div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <div key={order.id} className="bg-white border border-gray-200 rounded-lg p-6">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-start">
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Order ID</p>
                  <p className="text-sm font-mono text-gray-900">{order.id.substring(0, 8)}</p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Customer</p>
                  <p className="text-sm text-gray-900">{order.customerName || order.customerEmail}</p>
                  {order.businessAccountId && (
                    <p className="text-xs text-blue-600 mt-1">Business</p>
                  )}
                </div>

                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Date</p>
                  <p className="text-sm text-gray-900">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Total</p>
                  <p className="text-sm font-semibold text-gray-900">${order.totalAmount.toFixed(2)}</p>
                  {order.discountTotal > 0 && (
                    <p className="text-xs text-green-600">
                      -${order.discountTotal.toFixed(2)} discount
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Status</p>
                  <select
                    value={order.status}
                    onChange={(e) => handleStatusChange(order.id, e.target.value)}
                    className={`text-xs font-medium px-2 py-1 rounded border ${statusColors[order.status]} focus:outline-none focus:ring-2 focus:ring-brand-red`}
                  >
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="fulfilled">Fulfilled</option>
                  </select>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Items</p>
                <ul className="text-sm text-gray-600 space-y-1">
                  {order.lineItems.slice(0, 3).map((item, idx) => (
                    <li key={idx}>
                      {item.name} × {item.quantity}
                    </li>
                  ))}
                  {order.lineItems.length > 3 && (
                    <li className="text-gray-500">+{order.lineItems.length - 3} more items</li>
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
