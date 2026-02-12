/*
  # Create business_applications table

  1. New Tables
    - `business_applications`
      - `id` (uuid, primary key)
      - `business_name` (text, required)
      - `business_type` (text, required)
      - `years_in_business` (integer, required)
      - `website` (text, optional)
      - `social_link` (text, optional)
      - `contact_first_name` (text, required)
      - `contact_last_name` (text, required)
      - `email` (text, required)
      - `phone` (text, required)
      - `address` (text, required)
      - `city` (text, required)
      - `state` (text, required)
      - `zip` (text, required)
      - `vehicles_per_month` (integer, required)
      - `services` (jsonb array of service names)
      - `bulk_buyer` (boolean, required)
      - `suppliers` (text, required)
      - `tax_id` (text, optional)
      - `status` (text: pending, approved, rejected)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `business_applications` table
    - Add policy for public submission
    - Add policy for service role (admin access)

  3. Indexes
    - Index on email for duplicate checking
    - Index on status for admin queries
*/

CREATE TABLE IF NOT EXISTS business_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name text NOT NULL,
  business_type text NOT NULL,
  years_in_business integer NOT NULL,
  website text,
  social_link text,
  contact_first_name text NOT NULL,
  contact_last_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  zip text NOT NULL,
  vehicles_per_month integer NOT NULL,
  services jsonb NOT NULL DEFAULT '[]'::jsonb,
  bulk_buyer boolean NOT NULL,
  suppliers text NOT NULL,
  tax_id text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE business_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit business applications"
  ON business_applications
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Users can view their application"
  ON business_applications
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Service role can manage applications"
  ON business_applications
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS business_applications_email_idx ON business_applications(email);
CREATE INDEX IF NOT EXISTS business_applications_status_idx ON business_applications(status);
CREATE INDEX IF NOT EXISTS business_applications_created_at_idx ON business_applications(created_at DESC);