/*
  # Add shipping address to user profiles

  1. Modified Tables
    - `user_profiles`
      - `shipping_address` (text, nullable) - separate shipping address for customers

  2. Notes
    - The existing `address` column serves as billing address
    - `shipping_address` allows customers to set a different delivery address
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'shipping_address'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN shipping_address text;
  END IF;
END $$;
