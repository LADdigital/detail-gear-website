/*
  # Auto-create user profiles on signup

  1. Changes to `user_profiles`
    - Add `email` (text, nullable) for display convenience
    - Add `account_type` (text, default 'customer')

  2. Changes to `business_applications`
    - Add `existing_account_email` (text, nullable) for linking requests

  3. New trigger
    - `handle_new_user()` SECURITY DEFINER function
    - Fires AFTER INSERT on auth.users
    - Creates rows in `users` and `user_profiles` using signup metadata
    - Uses ON CONFLICT DO NOTHING for safety
    - Bypasses RLS so profiles are created even without a session
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'email'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN email text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_profiles' AND column_name = 'account_type'
  ) THEN
    ALTER TABLE user_profiles ADD COLUMN account_type text DEFAULT 'customer';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_applications' AND column_name = 'existing_account_email'
  ) THEN
    ALTER TABLE business_applications ADD COLUMN existing_account_email text;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, role, is_active)
  VALUES (NEW.id, NEW.email, 'customer', true)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_profiles (id, first_name, last_name, email, phone_number, account_type)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    NEW.email,
    NULLIF(NEW.raw_user_meta_data->>'phone', ''),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
