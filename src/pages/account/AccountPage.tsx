import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Package, LogOut, TrendingUp, Percent, Settings, Shield } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase, CustomerStats } from '../../lib/supabase';
import { getCategoryLabel } from '../../services/discountService';
import AccountProfileSection from './AccountProfileSection';
import AccountSecuritySection from './AccountSecuritySection';

type Tab = 'overview' | 'profile' | 'security';

export default function AccountPage() {
  const { user, isBusiness, signOut, businessStatus, accountDiscounts } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [profileName, setProfileName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (user) {
        const [statsResult, profileResult] = await Promise.all([
          supabase
            .from('customer_stats')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle(),
          supabase
            .from('user_profiles')
            .select('first_name, last_name')
            .eq('id', user.id)
            .maybeSingle(),
        ]);

        setStats(statsResult.data);
        if (profileResult.data) {
          const name = `${profileResult.data.first_name} ${profileResult.data.last_name}`.trim();
          setProfileName(name || null);
        }
      }
      setLoading(false);
    };

    fetchData();
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (isBusiness) {
    navigate('/account/business-account');
    return null;
  }

  const displayName = profileName || user?.first_name
    ? `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || profileName
    : null;

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: 'Overview', icon: <User className="w-4 h-4" /> },
    { key: 'profile', label: 'Edit Profile', icon: <Settings className="w-4 h-4" /> },
    { key: 'security', label: 'Security', icon: <Shield className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <h1>My Account</h1>
        {user && (
          <button
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 min-h-[44px] text-red-600 hover:text-red-700 active:text-red-800 text-sm font-semibold transition-colors self-start"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        )}
      </div>

      <div className="card p-5 sm:p-6 mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-brand-navy to-brand-navy-light flex items-center justify-center flex-shrink-0">
            <User className="w-6 h-6 text-white" />
          </div>
          <div className="min-w-0">
            {displayName && (
              <p className="font-semibold text-brand-navy text-lg truncate">{displayName}</p>
            )}
            <p className={`text-sm truncate ${displayName ? 'text-gray-500' : 'font-semibold text-brand-navy'}`}>
              {user?.email || 'Guest User'}
            </p>
            {user && (
              <p className="text-xs text-gray-400 mt-0.5">
                Member since {new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-1 mb-8 bg-white rounded-xl border border-gray-200 p-1.5 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg text-sm font-medium whitespace-nowrap transition-colors flex-1 justify-center ${
              activeTab === tab.key
                ? 'bg-brand-navy text-white shadow-sm'
                : 'text-gray-600 hover:text-brand-navy hover:bg-gray-50 active:bg-gray-100'
            }`}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
            <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <OverviewTab
          user={user}
          stats={stats}
          loading={loading}
          businessStatus={businessStatus}
          accountDiscounts={accountDiscounts}
        />
      )}

      {activeTab === 'profile' && <AccountProfileSection />}

      {activeTab === 'security' && <AccountSecuritySection />}
    </div>
  );
}

function OverviewTab({
  user,
  stats,
  loading,
  businessStatus,
  accountDiscounts,
}: {
  user: any;
  stats: CustomerStats | null;
  loading: boolean;
  businessStatus: any;
  accountDiscounts: any[];
}) {
  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-24 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {user && stats && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-brand-navy mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            Purchase History
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-lg p-4 border border-emerald-200">
              <p className="text-xs text-emerald-600 font-semibold mb-1">Lifetime Spend</p>
              <p className="text-2xl font-bold text-emerald-900">
                ${parseFloat(stats.lifetime_spend.toString()).toFixed(2)}
              </p>
            </div>
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
              <p className="text-xs text-blue-600 font-semibold mb-1">Total Orders</p>
              <p className="text-2xl font-bold text-blue-900">{stats.total_orders}</p>
            </div>
            <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4 border border-gray-200">
              <p className="text-xs text-gray-600 font-semibold mb-1">Member Since</p>
              <p className="text-2xl font-bold text-gray-900">
                {new Date(stats.created_at).getFullYear()}
              </p>
            </div>
          </div>
        </div>
      )}

      {user && accountDiscounts.length > 0 && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-brand-navy mb-4 flex items-center gap-2">
            <Percent className="w-5 h-5 text-emerald-600" />
            Your Discounts
          </h2>
          <div className="space-y-3">
            {accountDiscounts.map((d: any) => (
              <div key={d.id} className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                <div>
                  <p className="text-sm font-semibold text-emerald-900">{d.name}</p>
                  <p className="text-xs text-emerald-700">{getCategoryLabel(d.category)}</p>
                </div>
                <span className="text-lg font-bold text-emerald-700">
                  {d.type === 'fixed_amount'
                    ? `$${Number(d.value).toFixed(2)} off`
                    : `${d.value}% off`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <Link to="/account/orders" className="card p-5 flex items-center gap-4 hover:border-brand-red/30 group transition-all">
          <div className="w-10 h-10 rounded-lg bg-brand-red/10 flex items-center justify-center flex-shrink-0 group-hover:bg-brand-red/20 transition-colors">
            <Package className="w-5 h-5 text-brand-red" />
          </div>
          <div>
            <p className="text-sm font-semibold text-brand-navy">Order History</p>
            <p className="text-xs text-gray-500">View and track your orders</p>
          </div>
        </Link>

        {user && !businessStatus.hasApprovedAccount && !businessStatus.hasPendingApplication && (
          <Link to="/account/business" className="card p-5 flex items-center gap-4 hover:border-brand-red/30 border-2 border-brand-red/20 group transition-all">
            <div className="w-10 h-10 rounded-lg bg-brand-red/10 flex items-center justify-center flex-shrink-0 group-hover:bg-brand-red/20 transition-colors">
              <TrendingUp className="w-5 h-5 text-brand-red" />
            </div>
            <div>
              <p className="text-sm font-semibold text-brand-navy">Apply for Business Account</p>
              <p className="text-xs text-gray-500">Get wholesale pricing</p>
            </div>
          </Link>
        )}

        {user && businessStatus.hasPendingApplication && !businessStatus.hasApprovedAccount && (
          <div className="card p-5 flex items-center gap-4 border-2 border-blue-200 bg-blue-50">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-blue-900">Business Application Pending</p>
              <p className="text-xs text-blue-700">We'll review within 1-2 business days</p>
            </div>
          </div>
        )}

        {user && businessStatus.hasApprovedAccount && (
          <div className="card p-5 flex items-center gap-4 border-2 border-green-200 bg-green-50">
            <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-green-900">Business Account Active</p>
              <p className="text-xs text-green-700">You have access to business pricing</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
