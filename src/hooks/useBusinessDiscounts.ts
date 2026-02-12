import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getBusinessAccountDiscounts } from '../lib/discounts';
import { BusinessAccount } from '../lib/supabase';

export function useBusinessDiscounts() {
  const { user, isBusiness, accountDiscounts } = useAuth();
  const [businessAccount, setBusinessAccount] = useState<BusinessAccount | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isBusiness || !user) {
      setBusinessAccount(null);
      return;
    }

    const fetchAccount = async () => {
      setLoading(true);
      try {
        const account = await getBusinessAccountDiscounts(user.id);
        setBusinessAccount(account);
      } catch (err) {
        console.error('Error fetching business account:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAccount();
  }, [user, isBusiness]);

  return {
    businessAccount,
    accountDiscounts,
    loading,
    isDiscounted: !!businessAccount && isBusiness,
    hasAccountDiscounts: accountDiscounts.length > 0,
  };
}
