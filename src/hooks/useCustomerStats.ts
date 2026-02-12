import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export interface CustomerStats {
  lifetimeSpend: number;
  totalOrders: number;
  lastOrderAt: string | null;
  averageOrderValue: number;
}

export function useCustomerStats() {
  const { user } = useAuth();
  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    fetchStats();
  }, [user?.id]);

  async function fetchStats() {
    try {
      setLoading(true);
      setError(null);

      const { data, error: err } = await supabase
        .from('customer_stats')
        .select('*')
        .eq('user_id', user?.id)
        .maybeSingle();

      if (err) throw err;

      if (data) {
        const lifetimeSpend = parseFloat(data.lifetime_spend as string) || 0;
        const totalOrders = data.total_orders || 0;
        const averageOrderValue = totalOrders > 0 ? lifetimeSpend / totalOrders : 0;

        setStats({
          lifetimeSpend,
          totalOrders,
          lastOrderAt: data.last_order_at,
          averageOrderValue,
        });
      } else {
        setStats({
          lifetimeSpend: 0,
          totalOrders: 0,
          lastOrderAt: null,
          averageOrderValue: 0,
        });
      }
    } catch (err) {
      console.error('Error fetching customer stats:', err);
      setError('Failed to load statistics');
    } finally {
      setLoading(false);
    }
  }

  return { stats, loading, error, refetch: fetchStats };
}
