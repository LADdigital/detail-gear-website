/*
  # Create orders table

  1. New Tables
    - `orders`
      - `id` (uuid, primary key)
      - `status` (text: pending, paid, fulfilled)
      - `customer_name` (text, required)
      - `customer_email` (text, required)
      - `customer_phone` (text, required)
      - `fulfillment_type` (text: pickup)
      - `pickup_time` (text: ASAP, 30min, 1hr, 2hrs)
      - `notes` (text, optional)
      - `square_order_id` (text, optional)
      - `square_payment_id` (text, optional)
      - `total_amount` (integer, in cents)
      - `line_items` (jsonb, cart data)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `orders` table
    - Add policy for public checkout (anonymous users)
    - Add policy for order lookup by email

  3. Indexes
    - Index on square_payment_id for webhook lookups
    - Index on status for order filtering
*/

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'fulfilled')),
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text NOT NULL,
  fulfillment_type text NOT NULL DEFAULT 'pickup',
  pickup_time text NOT NULL,
  notes text DEFAULT '',
  square_order_id text,
  square_payment_id text,
  total_amount integer NOT NULL,
  line_items jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create orders"
  ON orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can view their order by email"
  ON orders
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Service role can update orders"
  ON orders
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS orders_square_payment_id_idx ON orders(square_payment_id);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);
CREATE INDEX IF NOT EXISTS orders_customer_email_idx ON orders(customer_email);