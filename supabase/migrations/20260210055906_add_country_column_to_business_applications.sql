/*
  # Add country column to business_applications

  1. Modified Tables
    - `business_applications`
      - Added `country` (text, nullable, default empty string) - stores the applicant's country

  2. Important Notes
    - Column is nullable with a default to avoid breaking existing rows
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'country'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN country text DEFAULT '';
  END IF;
END $$;