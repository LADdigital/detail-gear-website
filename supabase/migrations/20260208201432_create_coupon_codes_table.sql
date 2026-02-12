/*
  # Create coupon_codes table and add coupon tracking to orders

  1. New Tables
    - `coupon_codes`
      - `id` (uuid, primary key)
      - `code` (text, unique, uppercase coupon code)
      - `type` (text, 'percentage' or 'fixed')
      - `value` (numeric, discount amount or percentage)
      - `active` (boolean, default true)
      - `starts_at` (timestamptz, nullable, start of validity)
      - `ends_at` (timestamptz, nullable, end of validity)
      - `max_uses` (integer, nullable, usage cap)
      - `times_used` (integer, default 0)
      - `min_order_total` (numeric, nullable, minimum order in dollars)
      - `created_at` (timestamptz)

  2. Modified Tables
    - `pickup_orders` - add `coupon_code` (text, nullable) and `discount_amount` (integer, nullable, in cents)

  3. Security
    - Enable RLS on `coupon_codes`
    - Admin-only policies for full CRUD
    - Authenticated users can SELECT active coupons (for validation)
*/

CREATE TABLE IF NOT EXISTS coupon_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  type text NOT NULL CHECK (type IN ('percentage', 'fixed')),
  value numeric NOT NULL CHECK (value > 0),
  active boolean NOT NULL DEFAULT true,
  starts_at timestamptz,
  ends_at timestamptz,
  max_uses integer,
  times_used integer NOT NULL DEFAULT 0,
  min_order_total numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE coupon_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage coupons"
  ON coupon_codes
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );

CREATE POLICY "Authenticated users can view active coupons"
  ON coupon_codes
  FOR SELECT
  TO authenticated
  USING (active = true);

CREATE POLICY "Anon users can view active coupons for validation"
  ON coupon_codes
  FOR SELECT
  TO anon
  USING (active = true);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pickup_orders' AND column_name = 'coupon_code'
  ) THEN
    ALTER TABLE pickup_orders ADD COLUMN coupon_code text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pickup_orders' AND column_name = 'discount_amount'
  ) THEN
    ALTER TABLE pickup_orders ADD COLUMN discount_amount integer DEFAULT 0;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_coupon_codes_code ON coupon_codes (code);
CREATE INDEX IF NOT EXISTS idx_coupon_codes_active ON coupon_codes (active);
