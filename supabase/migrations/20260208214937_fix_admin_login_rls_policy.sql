/*
  # Fix Admin Login RLS Policy Issue

  ## Problem
  The admin login was failing with "Admin access denied" because of a circular dependency in RLS policies.
  The "Admins can view all users" policy checks if the user is an admin, but to check that, 
  the user needs to be able to read their own record from the users table first.

  ## Solution
  Ensure the "Users can view own profile" policy allows authenticated users to read their own 
  record (including the role field) immediately after authentication, without requiring 
  admin privileges.

  ## Changes
  1. Drop and recreate the "Users can view own profile" policy to ensure it works correctly
  2. This allows the admin check in adminAuthService.ts to successfully read the user's role
*/

-- Drop the existing policy
DROP POLICY IF EXISTS "Users can view own profile" ON users;

-- Recreate it to explicitly allow users to read their own record
CREATE POLICY "Users can view own profile" 
ON users FOR SELECT 
TO authenticated 
USING (auth.uid() = id);
