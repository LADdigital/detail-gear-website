/*
  # Create business_accounts table for managing approved business customers with discounts

  1. New Tables
    - `business_accounts`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to users.id, unique)
      - `application_id` (uuid, foreign key to business_applications.id)
      - `business_name` (text)
      - `discount_chemicals` (integer, percentage 0-100)
      - `discount_tools` (integer, percentage 0-100)
      - `discount_polishers` (integer, percentage 0-100)
      - `approved_at` (timestamp)
      - `notes` (text, admin-only)
      - `is_active` (boolean)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `business_accounts` table
    - Users can view their own business account
    - Admins can view all accounts
    - Admins can update accounts
*/

CREATE TABLE IF NOT EXISTS business_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  application_id uuid REFERENCES business_applications(id) ON DELETE SET NULL,
  business_name text NOT NULL,
  discount_chemicals integer DEFAULT 0 CHECK (discount_chemicals >= 0 AND discount_chemicals <= 100),
  discount_tools integer DEFAULT 0 CHECK (discount_tools >= 0 AND discount_tools <= 100),
  discount_polishers integer DEFAULT 0 CHECK (discount_polishers >= 0 AND discount_polishers <= 100),
  approved_at timestamptz NOT NULL,
  notes text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE business_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own business account"
  ON business_accounts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all business accounts"
  ON business_accounts FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );

CREATE POLICY "Admins can update business accounts"
  ON business_accounts FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );

CREATE INDEX idx_business_accounts_user_id ON business_accounts(user_id);
CREATE INDEX idx_business_accounts_application_id ON business_accounts(application_id);
CREATE INDEX idx_business_accounts_is_active ON business_accounts(is_active);
