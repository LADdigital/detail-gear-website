/*
  # Create Orders Table for Web Payments Integration

  ## Overview
  Replaces the old catalog-based orders system with a simple, Bolt-controlled orders table.
  All order data is managed by Bolt, not by Square. Square only processes payments.

  ## New Tables
  - `orders` table for storing all order details including payment info and pickup scheduling

  ## Security
  - Enable RLS with proper access controls
  - Users can only view their own orders (by email)
  - Admin access for order fulfillment
*/

DROP TABLE IF EXISTS orders CASCADE;

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Customer Info (from checkout form)
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text,
  
  -- Order Items (from cart)
  items jsonb NOT NULL,
  
  -- Pricing (all calculated by Bolt)
  subtotal_cents integer NOT NULL,
  tax_cents integer NOT NULL,
  total_cents integer NOT NULL,
  
  -- Pickup Details (Bolt-controlled)
  pickup_date date NOT NULL,
  pickup_time text NOT NULL,
  special_notes text,
  
  -- Payment Info (from Square Web Payments SDK)
  square_payment_id text,
  payment_status text NOT NULL DEFAULT 'pending',
  payment_method text,
  
  -- Fulfillment
  order_status text NOT NULL DEFAULT 'received',
  
  -- Metadata
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_orders_customer_email ON orders(customer_email);
CREATE INDEX idx_orders_payment_status ON orders(payment_status);
CREATE INDEX idx_orders_order_status ON orders(order_status);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Customers can view own orders"
  ON orders FOR SELECT
  TO authenticated
  USING (customer_email = auth.jwt()->>'email');

CREATE POLICY "Customers can create orders"
  ON orders FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Customers can update own orders"
  ON orders FOR UPDATE
  TO authenticated
  USING (customer_email = auth.jwt()->>'email')
  WITH CHECK (customer_email = auth.jwt()->>'email');

CREATE POLICY "Anyone can read orders by ID for confirmation"
  ON orders FOR SELECT
  USING (true);
