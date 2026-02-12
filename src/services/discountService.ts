import { supabase } from '../lib/supabase';

export interface AccountDiscount {
  id: string;
  user_id: string;
  name: string;
  type: 'percentage' | 'fixed_amount' | 'conditional';
  value: number;
  category: 'chemicals' | 'tools' | 'polishers' | 'all';
  min_order_amount: number;
  is_active: boolean;
  starts_at: string | null;
  expires_at: string | null;
  created_by: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AccountDiscountWithUser extends AccountDiscount {
  user_email?: string;
  user_role?: string;
  business_name?: string;
}

export interface CreateDiscountPayload {
  user_id: string;
  name: string;
  type: 'percentage' | 'fixed_amount' | 'conditional';
  value: number;
  category: 'chemicals' | 'tools' | 'polishers' | 'all';
  min_order_amount?: number;
  is_active?: boolean;
  starts_at?: string | null;
  expires_at?: string | null;
  notes?: string | null;
}

export async function getAllAccountDiscounts(): Promise<AccountDiscountWithUser[]> {
  const { data: discounts, error } = await supabase
    .from('account_discounts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching account discounts:', error);
    return [];
  }

  if (!discounts || discounts.length === 0) return [];

  const userIds = [...new Set(discounts.map((d: AccountDiscount) => d.user_id))];
  const { data: users } = await supabase
    .from('users')
    .select('id, email, role')
    .in('id', userIds);

  const { data: businessAccounts } = await supabase
    .from('business_accounts')
    .select('user_id, business_name')
    .in('user_id', userIds);

  const userMap = new Map((users || []).map((u: { id: string; email: string; role: string }) => [u.id, u]));
  const businessMap = new Map((businessAccounts || []).map((b: { user_id: string; business_name: string }) => [b.user_id, b]));

  return discounts.map((d: AccountDiscount) => {
    const user = userMap.get(d.user_id);
    const business = businessMap.get(d.user_id);
    return {
      ...d,
      user_email: user?.email,
      user_role: user?.role,
      business_name: business?.business_name,
    };
  });
}

export async function getDiscountsForUser(userId: string): Promise<AccountDiscount[]> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('account_discounts')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`expires_at.is.null,expires_at.gte.${now}`)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching user discounts:', error);
    return [];
  }

  return (data || []) as AccountDiscount[];
}

export async function createAccountDiscount(
  payload: CreateDiscountPayload,
  adminUserId: string
): Promise<{ data: AccountDiscount | null; error: string | null }> {
  const { data, error } = await supabase
    .from('account_discounts')
    .insert({
      ...payload,
      min_order_amount: payload.min_order_amount || 0,
      is_active: payload.is_active ?? true,
      starts_at: payload.starts_at || null,
      expires_at: payload.expires_at || null,
      notes: payload.notes || null,
      created_by: adminUserId,
    })
    .select()
    .maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as AccountDiscount | null, error: null };
}

export async function updateAccountDiscount(
  id: string,
  updates: Partial<CreateDiscountPayload>
): Promise<{ data: AccountDiscount | null; error: string | null }> {
  const { data, error } = await supabase
    .from('account_discounts')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as AccountDiscount | null, error: null };
}

export async function toggleDiscountActive(
  id: string,
  isActive: boolean
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('account_discounts')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    return { error: error.message };
  }

  return { error: null };
}

export async function deleteAccountDiscount(
  id: string
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('account_discounts')
    .delete()
    .eq('id', id);

  if (error) {
    return { error: error.message };
  }

  return { error: null };
}

export async function searchUsers(query: string): Promise<Array<{
  id: string;
  email: string;
  role: string;
  business_name?: string;
}>> {
  if (!query || query.length < 2) return [];

  const { data: users, error } = await supabase
    .from('users')
    .select('id, email, role')
    .ilike('email', `%${query}%`)
    .limit(10);

  if (error || !users) return [];

  const userIds = users.map((u: { id: string }) => u.id);
  const { data: businessAccounts } = await supabase
    .from('business_accounts')
    .select('user_id, business_name')
    .in('user_id', userIds);

  const businessMap = new Map((businessAccounts || []).map((b: { user_id: string; business_name: string }) => [b.user_id, b.business_name]));

  return users.map((u: { id: string; email: string; role: string }) => ({
    ...u,
    business_name: businessMap.get(u.id),
  }));
}

export function getDiscountStatus(discount: AccountDiscount): {
  label: string;
  color: string;
} {
  if (!discount.is_active) {
    return { label: 'Disabled', color: 'bg-gray-100 text-gray-700' };
  }

  const now = new Date();

  if (discount.starts_at && new Date(discount.starts_at) > now) {
    return { label: 'Scheduled', color: 'bg-sky-100 text-sky-700' };
  }

  if (discount.expires_at && new Date(discount.expires_at) < now) {
    return { label: 'Expired', color: 'bg-amber-100 text-amber-700' };
  }

  return { label: 'Active', color: 'bg-emerald-100 text-emerald-700' };
}

export function formatDiscountValue(discount: AccountDiscount): string {
  if (discount.type === 'percentage') {
    return `${discount.value}%`;
  }
  if (discount.type === 'fixed_amount') {
    return `$${Number(discount.value).toFixed(2)}`;
  }
  return `${discount.value}% (min $${Number(discount.min_order_amount).toFixed(2)})`;
}

export function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    all: 'All Categories',
    chemicals: 'Chemicals',
    tools: 'Tools',
    polishers: 'Polishers',
  };
  return labels[category] || category;
}
