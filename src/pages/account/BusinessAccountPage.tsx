import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { supabase, BusinessAccount, CustomerStats } from '../../lib/supabase';
import { AlertCircle, CheckCircle, LogOut, TrendingUp, Percent } from 'lucide-react';
import { getCategoryLabel } from '../../services/discountService';

export default function BusinessAccountPage() {
  const { user, isBusiness, signOut, accountDiscounts } = useAuth();
  const navigate = useNavigate();
  const [account, setAccount] = useState<BusinessAccount | null>(null);
  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isBusiness || !user) {
      navigate('/account/login');
      return;
    }

    fetchBusinessAccount();
  }, [user, isBusiness]);

  const fetchBusinessAccount = async () => {
    try {
      const { data, error } = await supabase
        .from('business_accounts')
        .select('*')
        .eq('user_id', user?.id)
        .maybeSingle();

      if (error) throw error;
      setAccount(data);

      const { data: statsData } = await supabase
        .from('customer_stats')
        .select('*')
        .eq('user_id', user?.id)
        .maybeSingle();

      setStats(statsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load account');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign out');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Loading your account...</p>
        </div>
      </div>
    );
  }

  if (!isBusiness || !account) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-600 mx-auto mb-4" />
          <p className="text-gray-900 font-semibold">Access Denied</p>
          <p className="text-gray-600">You do not have a business account</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <div className="flex items-start justify-between mb-8">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">Business Account</h1>
              <p className="text-gray-600">Welcome back, {user?.email}</p>
            </div>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 px-4 py-2 text-red-600 hover:text-red-700 font-semibold transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>

          <div className="border-t border-gray-200 pt-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-6">Account Details</h2>

            <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl p-6 mb-8 border border-red-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <p className="text-sm text-red-600 font-semibold">Business Pricing Active</p>
                  <p className="text-lg font-bold text-gray-900">{account.business_name}</p>
                </div>
              </div>
              <p className="text-sm text-gray-600">
                Your discounts are automatically applied when you shop with this account.
              </p>
            </div>

            <div className="space-y-6">
              <div>
                <p className="text-sm text-gray-600 mb-2">Email</p>
                <p className="text-lg font-semibold text-gray-900">{user?.email}</p>
              </div>

              {stats && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-emerald-600" />
                    Your Purchase History
                  </h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-lg p-6 border border-emerald-200">
                      <p className="text-sm text-emerald-600 font-semibold mb-2">Lifetime Spend</p>
                      <p className="text-3xl font-bold text-emerald-900">
                        ${parseFloat(stats.lifetime_spend.toString()).toFixed(2)}
                      </p>
                      <p className="text-xs text-emerald-600 mt-2">Total purchases</p>
                    </div>

                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6 border border-blue-200">
                      <p className="text-sm text-blue-600 font-semibold mb-2">Total Orders</p>
                      <p className="text-3xl font-bold text-blue-900">{stats.total_orders}</p>
                      <p className="text-xs text-blue-600 mt-2">Orders completed</p>
                    </div>

                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-6 border border-gray-200">
                      <p className="text-sm text-gray-600 font-semibold mb-2">Member Since</p>
                      <p className="text-3xl font-bold text-gray-900">
                        {new Date(stats.created_at).getFullYear()}
                      </p>
                      <p className="text-xs text-gray-600 mt-2">Account created</p>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Discount Rates</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6 border border-blue-200">
                    <p className="text-sm text-blue-600 font-semibold mb-2">Chemicals</p>
                    <p className="text-4xl font-bold text-blue-900">{account.discount_chemicals}%</p>
                    <p className="text-xs text-blue-600 mt-2">OFF professional chemicals</p>
                  </div>

                  <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6 border border-green-200">
                    <p className="text-sm text-green-600 font-semibold mb-2">Tools & Accessories</p>
                    <p className="text-4xl font-bold text-green-900">{account.discount_tools}%</p>
                    <p className="text-xs text-green-600 mt-2">OFF tools & microfiber</p>
                  </div>

                  <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg p-6 border border-teal-200">
                    <p className="text-sm text-teal-600 font-semibold mb-2">Polishers</p>
                    <p className="text-4xl font-bold text-teal-900">{account.discount_polishers}%</p>
                    <p className="text-xs text-teal-600 mt-2">OFF high-end polishers</p>
                  </div>
                </div>
              </div>

              {accountDiscounts.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Percent className="w-5 h-5 text-emerald-600" />
                    Special Discounts
                  </h3>
                  <div className="space-y-3">
                    {accountDiscounts.map((d) => (
                      <div key={d.id} className="flex items-center justify-between p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                        <div>
                          <p className="font-semibold text-emerald-900">{d.name}</p>
                          <p className="text-xs text-emerald-700 mt-0.5">{getCategoryLabel(d.category)}</p>
                        </div>
                        <span className="text-xl font-bold text-emerald-700">
                          {d.type === 'fixed_amount'
                            ? `$${Number(d.value).toFixed(2)} off`
                            : `${d.value}% off`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-gray-200 pt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Status</h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                    <span className="text-gray-700">Account Status</span>
                    <span className="px-3 py-1 bg-emerald-200 text-emerald-900 text-xs font-semibold rounded-full">
                      Active
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <span className="text-gray-700">Account Type</span>
                    <span className="px-3 py-1 bg-gray-200 text-gray-900 text-xs font-semibold rounded-full">
                      Business
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <span className="text-gray-700">Member Since</span>
                    <span className="text-gray-900 font-semibold">
                      {new Date(account.approved_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-200 mt-8 pt-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <button
                onClick={() => navigate('/shop')}
                className="w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors"
              >
                Start Shopping
              </button>
              <button
                onClick={() => navigate('/account/orders')}
                className="w-full px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-900 font-semibold rounded-lg transition-colors"
              >
                View Order History
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
