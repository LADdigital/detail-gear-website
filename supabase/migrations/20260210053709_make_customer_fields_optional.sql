/*
  # Make Customer Information Fields Optional

  1. Changes
    - Modify `pickup_orders` table to allow NULL values for customer_name, customer_email, and customer_phone
    - This enables guest checkout where no customer information is required

  2. Schema Changes
    - `customer_name`: text NOT NULL → text (nullable)
    - `customer_email`: text NOT NULL → text (nullable)
    - `customer_phone`: text NOT NULL → text (nullable)

  3. Purpose
    - Support anonymous/guest checkout flow
    - Allow orders to be placed without collecting customer data
    - Maintain backward compatibility with existing orders that have customer data

  4. Data Impact
    - No existing data is modified
    - Existing orders retain their customer information
    - New orders can be created without any customer data
*/

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pickup_orders' AND column_name = 'customer_name'
  ) THEN
    ALTER TABLE pickup_orders
    ALTER COLUMN customer_name DROP NOT NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pickup_orders' AND column_name = 'customer_email'
  ) THEN
    ALTER TABLE pickup_orders
    ALTER COLUMN customer_email DROP NOT NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pickup_orders' AND column_name = 'customer_phone'
  ) THEN
    ALTER TABLE pickup_orders
    ALTER COLUMN customer_phone DROP NOT NULL;
  END IF;
END $$;
