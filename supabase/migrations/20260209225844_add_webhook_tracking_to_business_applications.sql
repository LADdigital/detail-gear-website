/*
  # Add Webhook Tracking to Business Applications

  1. Changes to business_applications table
    - Add `approved_at` (timestamp) - When the application was approved by admin
    - Add `approved_by_admin_user_id` (text) - Which admin approved it
    - Add `webhook_sent_at` (timestamp) - When webhook was successfully sent to Make.com
    - Add `webhook_last_response` (text) - Last successful webhook response
    - Add `webhook_last_error` (text) - Last webhook error message
    - Add `has_existing_detail_gear_account` (boolean) - Whether applicant has existing account
    - Add `notes` (text) - Admin internal notes (separate from business_description)

  2. Purpose
    - Track webhook delivery status to Make.com
    - Enable webhook retry for failed attempts
    - Track approval workflow
    - Support existing account linking
*/

-- Add webhook tracking and approval fields to business_applications
DO $$
BEGIN
  -- Add approved_at if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'approved_at'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN approved_at timestamptz;
  END IF;

  -- Add approved_by_admin_user_id if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'approved_by_admin_user_id'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN approved_by_admin_user_id text;
  END IF;

  -- Add webhook_sent_at if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'webhook_sent_at'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN webhook_sent_at timestamptz;
  END IF;

  -- Add webhook_last_response if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'webhook_last_response'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN webhook_last_response text;
  END IF;

  -- Add webhook_last_error if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'webhook_last_error'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN webhook_last_error text;
  END IF;

  -- Add has_existing_detail_gear_account if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'has_existing_detail_gear_account'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN has_existing_detail_gear_account boolean DEFAULT false;
  END IF;

  -- Add notes if not exists (separate from business_description)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'notes'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN notes text;
  END IF;
END $$;

-- Update business_accounts table to ensure it matches requirements
DO $$
BEGIN
  -- Add pricing_config if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_accounts' AND column_name = 'pricing_config'
  ) THEN
    ALTER TABLE business_accounts ADD COLUMN pricing_config jsonb;
  END IF;

  -- Add status if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_accounts' AND column_name = 'status'
  ) THEN
    ALTER TABLE business_accounts ADD COLUMN status text DEFAULT 'active' CHECK (status IN ('active', 'suspended'));
  END IF;

  -- Add company_name if not exists (some versions call it business_name)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_accounts' AND column_name = 'company_name'
  ) THEN
    -- Check if business_name exists
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'business_accounts' AND column_name = 'business_name'
    ) THEN
      -- business_name already exists, no need to add company_name
      NULL;
    ELSE
      ALTER TABLE business_accounts ADD COLUMN company_name text;
    END IF;
  END IF;

  -- Add email if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_accounts' AND column_name = 'email'
  ) THEN
    ALTER TABLE business_accounts ADD COLUMN email text;
  END IF;

  -- Add phone if not exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_accounts' AND column_name = 'phone'
  ) THEN
    ALTER TABLE business_accounts ADD COLUMN phone text;
  END IF;
END $$;
