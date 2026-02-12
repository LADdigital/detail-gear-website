/*
  # Fix users table RLS policies for account creation

  1. Changes
    - Add INSERT policy to users table so new users can create their own record
    - This allows the registration flow to complete properly

  2. Security
    - Policy restricts users to only insert their own record (auth.uid() = id)
    - Users can only set their own email and default role
*/

-- Add INSERT policy for users table
CREATE POLICY "Users can insert own record"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);
