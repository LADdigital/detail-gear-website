/*
  # Create customer_stats table for lifetime spend tracking

  1. New Tables
    - `customer_stats`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to users.id, unique)
      - `lifetime_spend` (numeric, total amount spent)
      - `total_orders` (integer, count of completed orders)
      - `last_order_at` (timestamp, most recent order date)
      - `square_customer_id` (text, Square customer ID, unique)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `customer_stats` table
    - Users can view their own stats
    - Admins can view all stats
    - System can update stats after orders

  3. Notes
    - Tracks customer spending exclusively from website orders
    - Square customer ID stored for payment linking
    - No historical backfill of Square transaction data
*/

CREATE TABLE IF NOT EXISTS customer_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  lifetime_spend numeric(10, 2) DEFAULT 0.00 NOT NULL,
  total_orders integer DEFAULT 0 NOT NULL,
  last_order_at timestamptz,
  square_customer_id text UNIQUE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE customer_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own stats"
  ON customer_stats FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all stats"
  ON customer_stats FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );

CREATE POLICY "System can insert stats"
  ON customer_stats FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own stats"
  ON customer_stats FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can update all stats"
  ON customer_stats FOR UPDATE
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

CREATE INDEX idx_customer_stats_user_id ON customer_stats(user_id);
CREATE INDEX idx_customer_stats_square_customer_id ON customer_stats(square_customer_id);
CREATE INDEX idx_customer_stats_lifetime_spend ON customer_stats(lifetime_spend DESC);
CREATE INDEX idx_customer_stats_total_orders ON customer_stats(total_orders DESC);
