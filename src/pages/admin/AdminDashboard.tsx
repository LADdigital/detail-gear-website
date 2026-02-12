import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { FileText, Users, TrendingUp, Clock, ShoppingCart, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Stats {
  totalApplications: number;
  pendingApplications: number;
  approvedApplications: number;
  rejectedApplications: number;
  webhookFailedCount: number;
  activeCustomers: number;
  totalRevenue: number;
  totalOrders: number;
  totalOrderValue: number;
  averageOrderValue: number;
}

interface RecentActivity {
  id: string;
  type: 'application' | 'customer' | 'approval';
  description: string;
  timestamp: string;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({
    totalApplications: 0,
    pendingApplications: 0,
    approvedApplications: 0,
    rejectedApplications: 0,
    webhookFailedCount: 0,
    activeCustomers: 0,
    totalRevenue: 0,
    totalOrders: 0,
    totalOrderValue: 0,
    averageOrderValue: 0,
  });
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [appsRes, customersRes, ordersRes] = await Promise.all([
          supabase.from('business_applications').select('status, webhook_sent_at, webhook_last_error'),
          supabase.from('business_customers').select('lifetime_spend, status'),
          supabase.from('orders').select('total_amount'),
        ]);

        if (appsRes.data) {
          const apps = appsRes.data;
          const webhookFailed = apps.filter((a) =>
            a.webhook_last_error && !a.webhook_sent_at
          ).length;

          setStats((prev) => ({
            ...prev,
            totalApplications: apps.length,
            pendingApplications: apps.filter((a) => a.status === 'pending').length,
            approvedApplications: apps.filter((a) => a.status === 'approved').length,
            rejectedApplications: apps.filter((a) => a.status === 'rejected').length,
            webhookFailedCount: webhookFailed,
          }));
        }

        if (customersRes.data) {
          const customers = customersRes.data;
          const activeCount = customers.filter((c) => c.status === 'active').length;
          const totalSpend = customers.reduce((sum, c) => sum + (parseFloat(c.lifetime_spend?.toString() || '0')), 0);
          setStats((prev) => ({
            ...prev,
            activeCustomers: activeCount,
            totalRevenue: totalSpend,
          }));
        }

        if (ordersRes.data) {
          const orders = ordersRes.data;
          const totalOrders = orders.length;
          const totalOrderValue = orders.reduce((sum, o) => sum + (o.total_amount || 0), 0) / 100;
          const averageOrderValue = totalOrders > 0 ? totalOrderValue / totalOrders : 0;
          setStats((prev) => ({
            ...prev,
            totalOrders,
            totalOrderValue,
            averageOrderValue,
          }));
        }

        const recentApps = await supabase
          .from('business_applications')
          .select('id, status, created_at')
          .order('created_at', { ascending: false })
          .limit(5);

        if (recentApps.data) {
          const activity = recentApps.data.map((app) => ({
            id: app.id,
            type: 'application' as const,
            description: `New application submitted`,
            timestamp: app.created_at,
          }));
          setRecentActivity(activity);
        }
      } catch (err) {
        console.error('Error fetching stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const StatCard = ({ title, value, icon: Icon, color }: any) => (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        </div>
        <div className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center`}>
          <Icon size={20} className="text-white" />
        </div>
      </div>
    </div>
  );

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1 text-sm">Overview of your business program</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
        <StatCard
          title="Pending Applications"
          value={stats.pendingApplications}
          icon={FileText}
          color="bg-yellow-500"
        />
        <StatCard
          title="Approved Applications"
          value={stats.approvedApplications}
          icon={FileText}
          color="bg-green-500"
        />
        <Link to="/admin/business-applications?filter=webhook-failed" className="block">
          <div className="bg-white rounded-xl border-2 border-red-300 p-6 hover:border-red-400 transition-colors cursor-pointer">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-red-600 uppercase tracking-wide">Webhook Failed</p>
                <p className="text-2xl font-bold text-red-700 mt-1">{stats.webhookFailedCount}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-red-500 flex items-center justify-center">
                <AlertTriangle size={20} className="text-white" />
              </div>
            </div>
          </div>
        </Link>
        <StatCard
          title="Active Customers"
          value={stats.activeCustomers}
          icon={Users}
          color="bg-blue-500"
        />
        <StatCard
          title="Total Revenue"
          value={`$${stats.totalOrderValue.toFixed(2)}`}
          icon={TrendingUp}
          color="bg-emerald-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Recent Activity</h2>
          <div className="space-y-4">
            {recentActivity.length === 0 ? (
              <p className="text-gray-500 text-sm">No recent activity</p>
            ) : (
              recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start gap-4 pb-4 border-b border-gray-100 last:border-b-0 last:pb-0">
                  <Clock size={18} className="text-gray-400 mt-1 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{activity.description}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(activity.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Program Stats</h2>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-600">Total Applications</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalApplications}</p>
            </div>
            <div className="pt-4 border-t border-gray-200">
              <p className="text-sm text-gray-600">Approval Rate</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.totalApplications > 0
                  ? Math.round((stats.approvedApplications / stats.totalApplications) * 100)
                  : 0}%
              </p>
            </div>
            <div className="pt-4 border-t border-gray-200">
              <p className="text-sm text-gray-600">Avg. Lifetime Spend</p>
              <p className="text-2xl font-bold text-gray-900">
                ${stats.activeCustomers > 0 ? (stats.totalRevenue / stats.activeCustomers).toFixed(2) : 0}
              </p>
            </div>
            <div className="pt-4 border-t border-gray-200">
              <p className="text-sm text-gray-600">Avg. Order Value</p>
              <p className="text-2xl font-bold text-gray-900">
                ${stats.averageOrderValue.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
