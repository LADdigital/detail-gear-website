/*
  # Create Account Discounts Table

  ## Purpose
  Extends the discount system to support flexible, admin-managed discounts for
  ANY user (business or regular customer). This supplements the existing per-category
  business account discounts with a more flexible discount rules system.

  ## New Tables
  1. `account_discounts`
    - `id` (uuid, primary key) - Unique discount rule identifier
    - `user_id` (uuid, FK -> users.id) - The user this discount applies to
    - `name` (text) - Human-readable discount name (e.g., "VIP 20% Off Chemicals")
    - `type` (text) - Discount type: 'percentage', 'fixed_amount', or 'conditional'
    - `value` (numeric) - The discount value (percentage or dollar amount)
    - `category` (text) - Product category: 'chemicals', 'tools', 'polishers', or 'all'
    - `min_order_amount` (numeric) - Minimum order amount for conditional discounts
    - `is_active` (boolean) - Whether the discount is currently active
    - `starts_at` (timestamptz) - Optional start date for time-limited discounts
    - `expires_at` (timestamptz) - Optional expiration date
    - `created_by` (uuid, FK -> users.id) - Admin who created the discount
    - `notes` (text) - Internal notes about the discount
    - `created_at` (timestamptz) - When the record was created
    - `updated_at` (timestamptz) - When the record was last updated

  ## Security
  - RLS enabled on `account_discounts`
  - Admins can perform all CRUD operations
  - Authenticated users can view their own discounts only
  - Uses `is_current_user_admin()` function to avoid recursion

  ## Important Notes
  1. This table works alongside the existing `business_accounts` per-category discounts
  2. Both systems can coexist - account_discounts provides additional flexibility
  3. Supports time-limited discounts with start/end dates
  4. Conditional discounts require a minimum order amount to activate
*/

CREATE TABLE IF NOT EXISTS account_discounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('percentage', 'fixed_amount', 'conditional')),
  value numeric NOT NULL CHECK (value >= 0),
  category text NOT NULL DEFAULT 'all' CHECK (category IN ('chemicals', 'tools', 'polishers', 'all')),
  min_order_amount numeric DEFAULT 0 CHECK (min_order_amount >= 0),
  is_active boolean DEFAULT true,
  starts_at timestamptz,
  expires_at timestamptz,
  created_by uuid REFERENCES users(id),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_account_discounts_user_id ON account_discounts(user_id);
CREATE INDEX IF NOT EXISTS idx_account_discounts_active ON account_discounts(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_account_discounts_created_by ON account_discounts(created_by);

ALTER TABLE account_discounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own discounts"
  ON account_discounts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all discounts"
  ON account_discounts FOR SELECT
  TO authenticated
  USING (is_current_user_admin());

CREATE POLICY "Admins can create discounts"
  ON account_discounts FOR INSERT
  TO authenticated
  WITH CHECK (is_current_user_admin());

CREATE POLICY "Admins can update discounts"
  ON account_discounts FOR UPDATE
  TO authenticated
  USING (is_current_user_admin())
  WITH CHECK (is_current_user_admin());

CREATE POLICY "Admins can delete discounts"
  ON account_discounts FOR DELETE
  TO authenticated
  USING (is_current_user_admin());
