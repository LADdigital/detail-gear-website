/*
  # Remove Coupon and Pickup Time Functionality

  1. Drop Tables
    - `coupon_codes` - Drop entire table with all coupon data

  2. Modified Tables
    - `pickup_orders`
      - Remove `coupon_code` column
      - Remove `discount_amount` column
      - Remove `pickup_time` column

  3. Purpose
    - Clean up database by removing unused coupon system
    - Remove pickup time selection feature
    - Simplify order processing
*/

-- Drop coupon_codes table
DROP TABLE IF EXISTS coupon_codes CASCADE;

-- Remove coupon and pickup time columns from pickup_orders
DO $$
BEGIN
  -- Remove coupon_code if exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pickup_orders' AND column_name = 'coupon_code'
  ) THEN
    ALTER TABLE pickup_orders DROP COLUMN coupon_code;
  END IF;

  -- Remove discount_amount if exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pickup_orders' AND column_name = 'discount_amount'
  ) THEN
    ALTER TABLE pickup_orders DROP COLUMN discount_amount;
  END IF;

  -- Remove pickup_time if exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pickup_orders' AND column_name = 'pickup_time'
  ) THEN
    ALTER TABLE pickup_orders DROP COLUMN pickup_time;
  END IF;
END $$;
