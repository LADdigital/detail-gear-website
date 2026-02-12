/*
  # Remove Tax Column from Orders Table

  1. Changes
    - Remove `tax` column from `orders` table
    - This removes all tax-related data storage as tax calculations are no longer used

  2. Schema Changes
    - Drop `tax_cents` column from orders table (if it exists)

  3. Purpose
    - Remove tax calculation functionality from the database
    - Simplify order data structure to only store actual costs

  4. Data Impact
    - Historical tax data will be lost
    - New orders will not have tax information stored
    - Existing order totals represent the final price without tax calculations
*/

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'tax'
  ) THEN
    ALTER TABLE orders DROP COLUMN tax;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'tax_cents'
  ) THEN
    ALTER TABLE orders DROP COLUMN tax_cents;
  END IF;
END $$;
