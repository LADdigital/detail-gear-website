/*
  # Add Square Order and Payment IDs

  1. Changes
    - Add `square_order_id` column to `pickup_orders` table for storing Square order IDs
    - Add `square_payment_id` column to `pickup_orders` table for storing Square payment IDs
    
  2. Notes
    - These fields are optional and will be populated when using Square Web Payments SDK
    - The existing `square_transaction_id` column is preserved for backward compatibility
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pickup_orders' AND column_name = 'square_order_id'
  ) THEN
    ALTER TABLE pickup_orders ADD COLUMN square_order_id text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pickup_orders' AND column_name = 'square_payment_id'
  ) THEN
    ALTER TABLE pickup_orders ADD COLUMN square_payment_id text;
  END IF;
END $$;
