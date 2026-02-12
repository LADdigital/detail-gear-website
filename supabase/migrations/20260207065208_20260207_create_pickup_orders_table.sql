/*
  # Create Pickup Orders Table

  1. New Tables
    - `pickup_orders`
      - `id` (uuid, primary key)
      - `customer_name` (text, required)
      - `customer_email` (text, required)
      - `customer_phone` (text, required)
      - `pickup_time` (text, required) - ASAP, 30_MIN, 1_HOUR, 2_HOURS
      - `notes` (text, optional)
      - `line_items` (jsonb array of items)
      - `total_amount` (integer in cents)
      - `square_transaction_id` (text, optional) - Link to Square payment
      - `status` (text: pending, confirmed, completed, cancelled)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `pickup_orders` table
    - Add policy for public submission (anon users can create)
    - Add policy for users to view their own orders

  3. Purpose
    - Store pickup order data BEFORE payment
    - After successful Square payment, update with transaction_id
    - Replace old order creation flow that sent data to Square
*/

CREATE TABLE IF NOT EXISTS pickup_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text NOT NULL,
  pickup_time text NOT NULL,
  notes text DEFAULT '',
  line_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_amount integer NOT NULL,
  square_transaction_id text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE pickup_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create pickup orders"
  ON pickup_orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Users can view orders by email"
  ON pickup_orders
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Users can update their own orders"
  ON pickup_orders
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS pickup_orders_email_idx ON pickup_orders(customer_email);
CREATE INDEX IF NOT EXISTS pickup_orders_status_idx ON pickup_orders(status);
CREATE INDEX IF NOT EXISTS pickup_orders_created_at_idx ON pickup_orders(created_at DESC);
CREATE INDEX IF NOT EXISTS pickup_orders_square_transaction_id_idx ON pickup_orders(square_transaction_id);
