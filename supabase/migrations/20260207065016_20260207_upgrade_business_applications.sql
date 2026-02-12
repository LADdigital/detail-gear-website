/*
  # Upgrade Business Applications Table

  1. New Fields
    - `dba_name` (text, optional) - Trade name/DBA
    - `monthly_volume` (text) - Estimated monthly volume
    - `business_description` (text) - Short description of business
    - `permit_file_url` (text, optional) - URL to uploaded seller's permit
    - `permit_file_name` (text, optional) - Original filename of permit
    
  2. Changes
    - Rename `contact_first_name` + `contact_last_name` to `contact_full_name`
    - Rename `vehicles_per_month` to `estimated_volume` (will be a category, not number)
    - Keep existing fields for backwards compatibility
    
  3. Migration Strategy
    - Add new columns
    - Keep old columns for existing data
*/

DO $$
BEGIN
  -- Add new columns if they don't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'dba_name'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN dba_name text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'monthly_volume'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN monthly_volume text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'business_description'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN business_description text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'permit_file_url'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN permit_file_url text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'permit_file_name'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN permit_file_name text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'contact_full_name'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN contact_full_name text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'terms_agreed_at'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN terms_agreed_at timestamptz;
  END IF;
END $$;
