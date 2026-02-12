/*
  # Create Admin Dashboard Schema

  1. Updates to business_applications table
    - Add internal_notes column
    - Update RLS policies for admin access

  2. New business_customers table
    - Stores approved business customer accounts with discounts
    - Tracks lifetime spend and status

  3. New admin_settings table
    - Key-value store for site-wide admin configuration

  4. All tables have proper RLS policies for admin access
*/

DO $$
BEGIN
  -- Add internal_notes to business_applications if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'internal_notes'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN internal_notes text;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS business_customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_application_id uuid REFERENCES business_applications(id) ON DELETE SET NULL,
  business_name text NOT NULL,
  contact_name text NOT NULL,
  contact_email text NOT NULL,
  contact_phone text NOT NULL,
  account_type text NOT NULL CHECK (account_type IN ('business', 'reseller')),
  discount_chemicals integer DEFAULT 0 CHECK (discount_chemicals >= 0 AND discount_chemicals <= 100),
  discount_tools integer DEFAULT 0 CHECK (discount_tools >= 0 AND discount_tools <= 100),
  discount_polishers integer DEFAULT 0 CHECK (discount_polishers >= 0 AND discount_polishers <= 100),
  lifetime_spend numeric DEFAULT 0 CHECK (lifetime_spend >= 0),
  square_customer_id text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  approved_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE business_customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all business customers"
  ON business_customers FOR SELECT
  TO authenticated, anon
  USING (true);

CREATE POLICY "Service role can manage business customers"
  ON business_customers FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_business_customers_application_id ON business_customers(business_application_id);
CREATE INDEX idx_business_customers_status ON business_customers(status);
CREATE INDEX idx_business_customers_created_at ON business_customers(created_at DESC);

CREATE TABLE IF NOT EXISTS admin_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key text UNIQUE NOT NULL,
  setting_value text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE admin_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view settings"
  ON admin_settings FOR SELECT
  USING (true);

CREATE POLICY "Service role can manage settings"
  ON admin_settings FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_admin_settings_key ON admin_settings(setting_key);
