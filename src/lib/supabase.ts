import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('Missing Supabase credentials');
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export interface UserProfile {
  id: string;
  email: string;
  role: 'admin' | 'business' | 'customer';
  is_active: boolean;
  created_at: string;
  first_name?: string;
  last_name?: string;
}

export interface BusinessAccount {
  id: string;
  user_id: string;
  application_id: string;
  business_name: string;
  discount_chemicals: number;
  discount_tools: number;
  discount_polishers: number;
  approved_at: string;
  notes?: string;
  is_active: boolean;
}

export interface BusinessApplication {
  id: string;
  business_legal_name: string;
  dba_name?: string;
  business_type: string;
  primary_contact_name: string;
  email: string;
  phone: string;
  years_in_business: number;
  estimated_monthly_volume: string;
  short_business_description: string;
  permit_file_url?: string;
  status: 'pending' | 'approved' | 'rejected';
  submitted_at: string;
}

export interface CustomerStats {
  id: string;
  user_id: string;
  lifetime_spend: number;
  total_orders: number;
  last_order_at?: string;
  square_customer_id?: string;
  created_at: string;
  updated_at: string;
}
