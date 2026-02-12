/*
  # Fix Infinite Recursion in Users Table RLS Policies

  ## Problem
  The "Admins can view all users" and "Admins can update users" policies create infinite recursion.
  These policies check if a user is an admin by querying the users table, which triggers the same
  policies again, creating a circular dependency that Postgres detects as infinite recursion.

  Error: "infinite recursion detected in policy for relation 'users'" (42P17)

  ## Solution
  Create a security definer function that can check admin status without triggering RLS policies.
  This function runs with elevated privileges and bypasses RLS, breaking the circular dependency.

  ## Changes
  1. Create `is_current_user_admin()` security definer function
     - Checks if the current authenticated user has admin role
     - Bypasses RLS by running with function owner privileges
     - Returns boolean indicating admin status
  
  2. Drop existing circular policies
     - "Admins can view all users" (causes recursion)
     - "Admins can update users" (causes recursion)
  
  3. Create new policies using the security definer function
     - "Admins can view all users" (using is_current_user_admin())
     - "Admins can update users" (using is_current_user_admin())
  
  4. Keep existing non-circular policies unchanged
     - "Users can view own profile" (works correctly)
     - "Users can insert own record" (works correctly)

  ## Security Notes
  The security definer function is safe because:
  - It only checks the role of the authenticated user (auth.uid())
  - It doesn't accept parameters that could be manipulated
  - It only returns a boolean, not sensitive data
  - The RLS policies still control what data is accessible
*/

-- Step 1: Create security definer function to check admin status
-- This function bypasses RLS and safely checks if the current user is an admin
CREATE OR REPLACE FUNCTION is_current_user_admin()
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  user_role TEXT;
BEGIN
  -- Get the role of the currently authenticated user
  -- This query bypasses RLS because of SECURITY DEFINER
  SELECT role INTO user_role
  FROM users
  WHERE id = auth.uid();
  
  -- Return true if the user is an admin, false otherwise
  RETURN user_role = 'admin';
END;
$$;

-- Step 2: Drop the existing circular policies
DROP POLICY IF EXISTS "Admins can view all users" ON users;
DROP POLICY IF EXISTS "Admins can update users" ON users;

-- Step 3: Create new policies using the security definer function
-- These policies no longer create circular dependencies

CREATE POLICY "Admins can view all users"
ON users FOR SELECT
TO authenticated
USING (
  -- Allow users to see their own record OR if they are an admin
  auth.uid() = id OR is_current_user_admin()
);

CREATE POLICY "Admins can update users"
ON users FOR UPDATE
TO authenticated
USING (
  -- Allow admins to update any user record
  is_current_user_admin()
)
WITH CHECK (
  -- Ensure the update maintains data integrity
  is_current_user_admin()
);

-- Step 4: Add a helpful comment on the function
COMMENT ON FUNCTION is_current_user_admin() IS 
  'Security definer function to check if current user has admin role. Used by RLS policies to avoid infinite recursion.';
